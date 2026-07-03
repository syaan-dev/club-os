import {
  errorResponse,
  getAuthedUser,
  getClientForRequest,
  handlePost,
  jsonResponse,
} from "../_shared/http.ts";
import { requireEnum, requireString } from "../_shared/validation.ts";

type RegistrationTypeRow = {
  id: string;
  code: string;
  name: string;
  description: string;
  department_name: string;
};

type RequirementRow = {
  registration_type_id: string;
  state_code: string;
  state_name: string;
  document_name: string;
  document_details: string | null;
  sort_order: number;
};

const PURPOSE_VALUES = [
  "community",
  "sports",
  "cultural",
  "charitable",
  "education",
  "professional",
] as const;

const OPERATING_MODEL_VALUES = ["informal", "nonprofit"] as const;

function buildRecommendations(
  types: RegistrationTypeRow[],
  requirements: RequirementRow[],
  purpose: (typeof PURPOSE_VALUES)[number],
  operatingModel: (typeof OPERATING_MODEL_VALUES)[number],
) {
  const requirementsByType = new Map<string, RequirementRow[]>();
  for (const requirement of requirements) {
    const rows = requirementsByType.get(requirement.registration_type_id) ?? [];
    rows.push(requirement);
    requirementsByType.set(requirement.registration_type_id, rows);
  }

  const scoreByCode = new Map<string, number>();
  const reasonByCode = new Map<string, string[]>();
  const bump = (code: string, points: number, reason: string) => {
    scoreByCode.set(code, (scoreByCode.get(code) ?? 0) + points);
    const reasons = reasonByCode.get(code) ?? [];
    reasons.push(reason);
    reasonByCode.set(code, reasons);
  };

  if (operatingModel === "informal") {
    bump("informal_club", 4, "Lower compliance load for an informal setup.");
    bump("society", 1, "Still viable if you need a registered member body.");
  } else {
    bump("society", 2, "Suitable for member-driven non-profit clubs.");
    bump(
      "public_charitable_trust",
      2,
      "Common legal form for charitable objectives.",
    );
    bump("section8_company", 2, "Best for formal non-profit governance.");
  }

  if (
    purpose === "community" ||
    purpose === "sports" ||
    purpose === "cultural"
  ) {
    bump(
      "society",
      3,
      "Commonly used for local clubs and member-based operations.",
    );
    bump(
      "informal_club",
      1,
      "Can start informally before formal registration.",
    );
  }
  if (purpose === "charitable") {
    bump(
      "public_charitable_trust",
      3,
      "Strong fit for public charitable objectives.",
    );
    bump(
      "section8_company",
      2,
      "Good fit when stronger compliance and reporting are preferred.",
    );
  }
  if (purpose === "education" || purpose === "professional") {
    bump(
      "section8_company",
      3,
      "Preferred for structured operations and credibility.",
    );
    bump(
      "society",
      2,
      "Alternative for member-led educational/professional groups.",
    );
  }

  return types
    .map((type) => ({
      code: type.code,
      name: type.name,
      description: type.description,
      departmentName: type.department_name,
      score: scoreByCode.get(type.code) ?? 0,
      reasons: reasonByCode.get(type.code) ?? [],
      documents: (requirementsByType.get(type.id) ?? [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((requirement) => ({
          name: requirement.document_name,
          details: requirement.document_details,
        })),
    }))
    .filter((item) => item.documents.length > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

Deno.serve(
  handlePost(async (body, req) => {
    const client = getClientForRequest(req);
    await getAuthedUser(client);

    const countryCode = "IN";
    const stateCode = requireString(body, "stateCode", {
      min: 2,
      max: 4,
    }).toUpperCase();
    const purpose = requireEnum(body, "purpose", PURPOSE_VALUES);
    const operatingModel = requireEnum(
      body,
      "operatingModel",
      OPERATING_MODEL_VALUES,
    );

    const { data: types, error: typesError } = await client
      .from("club_registration_types")
      .select("id,code,name,description,department_name")
      .eq("country_code", countryCode);

    if (typesError || !types || types.length === 0) {
      return errorResponse(
        typesError?.message ?? "Guidance types not found",
        404,
      );
    }

    const typeIds = types.map((type) => type.id);
    const { data: requirements, error: requirementsError } = await client
      .from("club_registration_requirements")
      .select(
        "registration_type_id,state_code,state_name,document_name,document_details,sort_order",
      )
      .eq("state_code", stateCode)
      .in("registration_type_id", typeIds)
      .order("sort_order", { ascending: true });

    if (requirementsError) {
      return errorResponse(requirementsError.message, 400);
    }
    if (!requirements || requirements.length === 0) {
      return errorResponse(
        `No guidance is configured for state code '${stateCode}'`,
        404,
      );
    }

    const recommendations = buildRecommendations(
      types as RegistrationTypeRow[],
      requirements as RequirementRow[],
      purpose,
      operatingModel,
    );

    return jsonResponse({
      countryCode,
      stateCode,
      stateName: requirements[0].state_name,
      purpose,
      operatingModel,
      recommendations,
      disclaimer:
        "This is educational guidance only and not legal advice. Confirm exact forms, fees, and processes with the relevant department in your state.",
    });
  }),
);
