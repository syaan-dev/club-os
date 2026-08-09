/// <reference types="jest" />

import { fireEvent, waitFor } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { supabase } from "../lib/supabase";
import RootLayout from "../app/_layout";
import OtpScreen from "../app/index";
import PhoneVerifyScreen from "../app/phone-verify";
import ProfileSetupScreen from "../app/profile-setup";
import MemberRequestsScreen from "../app/member-requests";
import MemberProfileScreen from "../app/member-profile";
import HomeScreen from "../app/home";
import ClubScreen from "../app/club";
import TabsLayout from "../app/(tabs)/_layout";
import MembersScreen from "../app/(tabs)/members";
import ActivityScreen from "../app/(tabs)/activity";
import EconomyScreen from "../app/(tabs)/economy";
import SetupScreen from "../app/(tabs)/setup";

jest.mock("expo-contacts", () => ({
  requestPermissionsAsync: jest.fn(async () => ({ status: "granted" })),
  getContactsAsync: jest.fn(async () => ({ data: [] })),
  Fields: { PhoneNumbers: "phoneNumbers" },
}));

jest.mock("../lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      getUser: jest.fn(),
      signInWithOtp: jest.fn(),
      verifyOtp: jest.fn(),
      updateUser: jest.fn(),
      signOut: jest.fn(),
    },
    functions: {
      invoke: jest.fn(),
    },
    from: jest.fn(),
  },
}));

type QueryResult = { data: any; error: any };

type QueryState = {
  table: string;
  mode: "select" | "update" | "insert" | "delete";
  filters: Record<string, unknown>;
  payload?: unknown;
};

const createBuilder = (
  table: string,
  handler: (query: QueryState) => QueryResult,
) => {
  const state: QueryState = {
    table,
    mode: "select",
    filters: {},
  };

  const builder: any = {
    select: () => {
      state.mode = "select";
      return builder;
    },
    update: (payload: unknown) => {
      state.mode = "update";
      state.payload = payload;
      return builder;
    },
    insert: (payload: unknown) => {
      state.mode = "insert";
      state.payload = payload;
      return builder;
    },
    delete: () => {
      state.mode = "delete";
      return builder;
    },
    eq: (field: string, value: unknown) => {
      state.filters[`eq:${field}`] = value;
      return builder;
    },
    is: (field: string, value: unknown) => {
      state.filters[`is:${field}`] = value;
      return builder;
    },
    in: (field: string, value: unknown) => {
      state.filters[`in:${field}`] = value;
      return builder;
    },
    order: () => builder,
    limit: () => builder,
    single: async () => handler(state),
    maybeSingle: async () => handler(state),
    then: (
      resolve: (value: QueryResult) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise.resolve(handler(state)).then(resolve, reject),
  };

  return builder;
};

const mockSession = {
  access_token: "test",
  token_type: "bearer",
  expires_in: 3600,
  refresh_token: "refresh",
  user: {
    id: "user-id",
    phone: "+919876543210",
    email: "member@test.com",
    user_metadata: {},
  },
};

const APP_DIR = {
  _layout: RootLayout,
  index: OtpScreen,
  "phone-verify": PhoneVerifyScreen,
  "profile-setup": ProfileSetupScreen,
  "member-requests": MemberRequestsScreen,
  "member-profile": MemberProfileScreen,
  home: HomeScreen,
  club: ClubScreen,
  "(tabs)/_layout": TabsLayout,
  "(tabs)/members": MembersScreen,
  "(tabs)/activity": ActivityScreen,
  "(tabs)/economy": EconomyScreen,
  "(tabs)/setup": SetupScreen,
};

describe("App onboarding flows", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null },
    });
    (supabase.auth.onAuthStateChange as jest.Mock).mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: mockSession.user },
      error: null,
    });
    (supabase.auth.signInWithOtp as jest.Mock).mockResolvedValue({
      error: null,
    });
    (supabase.auth.verifyOtp as jest.Mock).mockResolvedValue({
      data: { session: mockSession },
      error: null,
    });
    (supabase.auth.updateUser as jest.Mock).mockResolvedValue({ error: null });
    (supabase.functions.invoke as jest.Mock).mockResolvedValue({
      data: {},
      error: null,
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) =>
      createBuilder(table, () => {
        if (table === "account_deletion_requests") {
          return { data: null, error: null };
        }
        return { data: [], error: null };
      }),
    );
  });

  it("sends OTP with normalized phone number", async () => {
    renderRouter(APP_DIR, { initialUrl: "/" });

    fireEvent.changeText(
      await screen.findByPlaceholderText("Phone number"),
      "9876543210",
    );
    fireEvent.press(screen.getByText("Send OTP"));

    await waitFor(() => {
      expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({
        phone: "+919876543210",
      });
    });
  });

  it("sends OTP with a normalized email when the email method is selected", async () => {
    renderRouter(APP_DIR, { initialUrl: "/" });

    fireEvent.press(await screen.findByText("Email"));
    fireEvent.changeText(
      screen.getByPlaceholderText("Email address"),
      "  Member@Test.com ",
    );
    fireEvent.press(screen.getByText("Send OTP"));

    await waitFor(() => {
      expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({
        email: "member@test.com",
      });
    });
  });

  const loginByEmailToPhoneStep = async () => {
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: { ...mockSession.user, phone: null } },
      error: null,
    });

    renderRouter(APP_DIR, { initialUrl: "/" });

    fireEvent.press(await screen.findByText("Email"));
    fireEvent.changeText(
      screen.getByPlaceholderText("Email address"),
      "member@test.com",
    );
    fireEvent.press(screen.getByText("Send OTP"));
    fireEvent.changeText(
      await screen.findByPlaceholderText("6-digit OTP"),
      "123456",
    );
    fireEvent.press(screen.getByText("Verify and continue"));

    expect(await screen.findByText("Add your phone")).toBeTruthy();
  };

  it("routes an email registration without a phone to the optional phone step and skips without linking a phone", async () => {
    await loginByEmailToPhoneStep();

    fireEvent.press(screen.getByText("Skip for now"));

    await waitFor(() => {
      expect(supabase.auth.updateUser).toHaveBeenCalledWith({
        data: { phone_prompt_dismissed: true },
      });
    });
    expect(supabase.auth.updateUser).not.toHaveBeenCalledWith(
      expect.objectContaining({ phone: expect.anything() }),
    );
  });

  it("links and verifies a phone number from the optional phone step", async () => {
    await loginByEmailToPhoneStep();

    fireEvent.changeText(
      screen.getByPlaceholderText("Phone number"),
      "9876543210",
    );
    fireEvent.press(screen.getByText("Send code"));

    await waitFor(() => {
      expect(supabase.auth.updateUser).toHaveBeenCalledWith({
        phone: "+919876543210",
      });
    });

    fireEvent.changeText(
      await screen.findByPlaceholderText("6-digit code"),
      "123456",
    );
    fireEvent.press(screen.getByText("Verify and continue"));

    await waitFor(() => {
      expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({
        phone: "+919876543210",
        token: "123456",
        type: "phone_change",
      });
    });
  });

  it("shows the home page with club invitations after login when pending invites exist", async () => {
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: mockSession },
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) =>
      createBuilder(table, (query) => {
        if (
          table === "members" &&
          query.mode === "select" &&
          query.filters["eq:user_id"]
        ) {
          return { data: [], error: null };
        }
        if (table === "club_invites" && query.mode === "select") {
          return {
            data: [
              {
                id: "inv1",
                club_id: "club1",
                token: "token1",
                status: "pending",
              },
              {
                id: "inv2",
                club_id: "club2",
                token: "token2",
                status: "pending",
              },
            ],
            error: null,
          };
        }
        if (
          table === "members" &&
          query.mode === "select" &&
          query.filters["eq:phone"]
        ) {
          return {
            data: [
              { id: "mem1", club_id: "club1" },
              { id: "mem2", club_id: "club2" },
            ],
            error: null,
          };
        }
        if (table === "clubs" && query.mode === "select") {
          return {
            data: [
              { id: "club1", name: "Chess Club" },
              { id: "club2", name: "Cycling Club" },
            ],
            error: null,
          };
        }
        if (table === "account_deletion_requests" && query.mode === "select") {
          return { data: null, error: null };
        }
        return { data: [], error: null };
      }),
    );

    renderRouter(APP_DIR, { initialUrl: "/" });

    expect(await screen.findByText("Your clubs")).toBeTruthy();
    expect(await screen.findByText("Club invitations")).toBeTruthy();
    expect(await screen.findByText("Chess Club")).toBeTruthy();
    expect(await screen.findByText("Cycling Club")).toBeTruthy();
  });

  it("accepts a membership request and moves to profile completion", async () => {
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: mockSession },
    });

    (supabase.from as jest.Mock).mockImplementation((table: string) =>
      createBuilder(table, (query) => {
        if (
          table === "members" &&
          query.mode === "select" &&
          query.filters["eq:user_id"]
        ) {
          return { data: [], error: null };
        }
        if (table === "club_invites" && query.mode === "select") {
          return {
            data: [
              {
                id: "inv1",
                club_id: "club1",
                token: "token1",
                status: "pending",
              },
            ],
            error: null,
          };
        }
        if (
          table === "members" &&
          query.mode === "select" &&
          query.filters["eq:phone"]
        ) {
          return {
            data: [{ id: "mem1", club_id: "club1" }],
            error: null,
          };
        }
        if (table === "clubs" && query.mode === "select") {
          return {
            data: [{ id: "club1", name: "Chess Club" }],
            error: null,
          };
        }
        if (table === "club_invites" && query.mode === "update") {
          return {
            data: [{ id: "inv1", status: "accepted" }],
            error: null,
          };
        }
        if (table === "account_deletion_requests" && query.mode === "select") {
          return { data: null, error: null };
        }
        return { data: [], error: null };
      }),
    );

    renderRouter(APP_DIR, { initialUrl: "/" });

    expect(await screen.findByText("Your clubs")).toBeTruthy();
    fireEvent.press(screen.getByText("Accept invitation"));

    expect(await screen.findByText("Join the club")).toBeTruthy();
  });

  it("restores account access when pending_grace deletion is cancelled from auth screen", async () => {
    let deletionPending = true;

    (supabase.functions.invoke as jest.Mock).mockImplementation(
      async (name: string) => {
        if (name === "cancel-account-deletion") {
          deletionPending = false;
          return { data: { status: "cancelled_by_user" }, error: null };
        }
        return { data: {}, error: null };
      },
    );

    (supabase.from as jest.Mock).mockImplementation((table: string) =>
      createBuilder(table, (query) => {
        if (table === "account_deletion_requests" && query.mode === "select") {
          if (deletionPending) {
            return {
              data: {
                id: "del-1",
                status: "pending_grace",
                grace_ends_at: "2026-08-12T00:00:00.000Z",
              },
              error: null,
            };
          }
          return { data: null, error: null };
        }

        if (
          table === "members" &&
          query.mode === "select" &&
          query.filters["eq:user_id"]
        ) {
          return { data: [], error: null };
        }

        if (table === "club_invites" && query.mode === "select") {
          return { data: [], error: null };
        }

        return { data: [], error: null };
      }),
    );

    renderRouter(APP_DIR, { initialUrl: "/" });

    fireEvent.changeText(
      await screen.findByPlaceholderText("Phone number"),
      "9876543210",
    );
    fireEvent.press(screen.getByText("Send OTP"));

    fireEvent.changeText(
      await screen.findByPlaceholderText("6-digit OTP"),
      "123456",
    );
    fireEvent.press(screen.getByText("Verify and continue"));

    expect(await screen.findByText("Deletion scheduled")).toBeTruthy();
    fireEvent.press(screen.getByText("Restore account"));

    await waitFor(() => {
      expect(supabase.functions.invoke).toHaveBeenCalledWith(
        "cancel-account-deletion",
      );
    });

    expect(await screen.findByText("Complete your profile")).toBeTruthy();
  });

  it("blocks access when deletion is already running", async () => {
    (supabase.auth.signOut as jest.Mock).mockResolvedValue({ error: null });

    (supabase.from as jest.Mock).mockImplementation((table: string) =>
      createBuilder(table, (query) => {
        if (table === "account_deletion_requests" && query.mode === "select") {
          return {
            data: {
              id: "del-running",
              status: "running",
              grace_ends_at: "2026-07-01T00:00:00.000Z",
            },
            error: null,
          };
        }

        return { data: [], error: null };
      }),
    );

    renderRouter(APP_DIR, { initialUrl: "/" });

    fireEvent.changeText(
      await screen.findByPlaceholderText("Phone number"),
      "9876543210",
    );
    fireEvent.press(screen.getByText("Send OTP"));

    fireEvent.changeText(
      await screen.findByPlaceholderText("6-digit OTP"),
      "123456",
    );
    fireEvent.press(screen.getByText("Verify and continue"));

    await waitFor(() => {
      expect(screen.queryByText("Deletion scheduled")).toBeNull();
    });

    expect(supabase.auth.signOut).toHaveBeenCalled();
    expect(await screen.findByText("Sign in")).toBeTruthy();
  });

  it("keeps pending deletion UI when restore call fails", async () => {
    let deletionPending = true;

    (supabase.functions.invoke as jest.Mock).mockImplementation(
      async (name: string) => {
        if (name === "cancel-account-deletion") {
          return {
            data: null,
            error: { message: "restore failed" },
          };
        }
        return { data: {}, error: null };
      },
    );

    (supabase.from as jest.Mock).mockImplementation((table: string) =>
      createBuilder(table, (query) => {
        if (table === "account_deletion_requests" && query.mode === "select") {
          if (deletionPending) {
            return {
              data: {
                id: "del-2",
                status: "pending_grace",
                grace_ends_at: "2026-08-12T00:00:00.000Z",
              },
              error: null,
            };
          }
          return { data: null, error: null };
        }

        if (
          table === "members" &&
          query.mode === "select" &&
          query.filters["eq:user_id"]
        ) {
          return { data: [], error: null };
        }

        if (table === "club_invites" && query.mode === "select") {
          return { data: [], error: null };
        }

        return { data: [], error: null };
      }),
    );

    renderRouter(APP_DIR, { initialUrl: "/" });

    fireEvent.changeText(
      await screen.findByPlaceholderText("Phone number"),
      "9876543210",
    );
    fireEvent.press(screen.getByText("Send OTP"));

    fireEvent.changeText(
      await screen.findByPlaceholderText("6-digit OTP"),
      "123456",
    );
    fireEvent.press(screen.getByText("Verify and continue"));

    expect(await screen.findByText("Deletion scheduled")).toBeTruthy();
    fireEvent.press(screen.getByText("Restore account"));

    await waitFor(() => {
      expect(supabase.functions.invoke).toHaveBeenCalledWith(
        "cancel-account-deletion",
      );
    });

    // Cancellation failed, so the pending-grace restore screen remains visible.
    expect(await screen.findByText("Deletion scheduled")).toBeTruthy();
    expect(await screen.findByText("restore failed")).toBeTruthy();

    // We should not continue into onboarding while restore fails.
    expect(screen.queryByText("Complete your profile")).toBeNull();

    deletionPending = false;
  });
});
