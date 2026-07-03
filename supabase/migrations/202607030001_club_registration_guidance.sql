-- Guidance catalog for club-registration education during club creation.
-- India scope: state/UT-wise requirements across common legal structures.

create table if not exists public.club_registration_types (
  id uuid primary key default gen_random_uuid(),
  country_code varchar(2) not null,
  code varchar(60) not null,
  name varchar(140) not null,
  description text not null,
  department_name varchar(200) not null,
  is_nonprofit boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country_code, code)
);

create table if not exists public.club_registration_requirements (
  id uuid primary key default gen_random_uuid(),
  registration_type_id uuid not null
    references public.club_registration_types(id) on delete cascade,
  state_code varchar(4) not null,
  state_name varchar(120) not null,
  document_name varchar(220) not null,
  document_details text,
  sort_order int not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (registration_type_id, state_code, document_name)
);

create index if not exists idx_registration_requirements_type_state
  on public.club_registration_requirements(registration_type_id, state_code, sort_order);

drop trigger if exists trg_club_registration_types_updated_at on public.club_registration_types;
create trigger trg_club_registration_types_updated_at
before update on public.club_registration_types
for each row execute function public.set_updated_at();

drop trigger if exists trg_registration_requirements_updated_at on public.club_registration_requirements;
create trigger trg_registration_requirements_updated_at
before update on public.club_registration_requirements
for each row execute function public.set_updated_at();

-- Seed legal structures (India).
with upserted_types as (
  insert into public.club_registration_types
    (country_code, code, name, description, department_name, is_nonprofit)
  values
    (
      'IN',
      'informal_club',
      'Informal Club',
      'A simple, unregistered member group suitable for small local activities. Lower legal burden, but limited legal standing.',
      'No mandatory registration department',
      false
    ),
    (
      'IN',
      'society',
      'Society',
      'Member-run non-profit body often used for sports, culture, and community clubs under state Society Acts.',
      'Registrar of Societies (State Government)',
      true
    ),
    (
      'IN',
      'public_charitable_trust',
      'Public Charitable Trust',
      'Trust structure commonly used for charitable/public-benefit initiatives with trustees managing the trust deed.',
      'Sub-Registrar / Charity Commissioner (State Government)',
      true
    ),
    (
      'IN',
      'section8_company',
      'Section 8 Company',
      'A formal non-profit company under Companies Act with stronger governance and national credibility.',
      'Ministry of Corporate Affairs (Registrar of Companies)',
      true
    )
  on conflict (country_code, code)
  do update set
    name = excluded.name,
    description = excluded.description,
    department_name = excluded.department_name,
    is_nonprofit = excluded.is_nonprofit
  returning id, code
),
india_states(state_code, state_name) as (
  values
    ('AN', 'Andaman and Nicobar Islands'),
    ('AP', 'Andhra Pradesh'),
    ('AR', 'Arunachal Pradesh'),
    ('AS', 'Assam'),
    ('BR', 'Bihar'),
    ('CH', 'Chandigarh'),
    ('CG', 'Chhattisgarh'),
    ('DN', 'Dadra and Nagar Haveli and Daman and Diu'),
    ('DL', 'Delhi'),
    ('GA', 'Goa'),
    ('GJ', 'Gujarat'),
    ('HR', 'Haryana'),
    ('HP', 'Himachal Pradesh'),
    ('JH', 'Jharkhand'),
    ('JK', 'Jammu and Kashmir'),
    ('KA', 'Karnataka'),
    ('KL', 'Kerala'),
    ('LA', 'Ladakh'),
    ('LD', 'Lakshadweep'),
    ('MH', 'Maharashtra'),
    ('ML', 'Meghalaya'),
    ('MN', 'Manipur'),
    ('MP', 'Madhya Pradesh'),
    ('MZ', 'Mizoram'),
    ('NL', 'Nagaland'),
    ('OR', 'Odisha'),
    ('PB', 'Punjab'),
    ('PY', 'Puducherry'),
    ('RJ', 'Rajasthan'),
    ('SK', 'Sikkim'),
    ('TN', 'Tamil Nadu'),
    ('TR', 'Tripura'),
    ('TS', 'Telangana'),
    ('UK', 'Uttarakhand'),
    ('UP', 'Uttar Pradesh'),
    ('WB', 'West Bengal')
),
type_documents(type_code, sort_order, document_name, document_details) as (
  values
    ('informal_club', 1, 'Member list (founding members)', 'Basic list of founding members with contact details and signatures.'),
    ('informal_club', 2, 'Club constitution / by-laws', 'Simple internal rules defining purpose, membership, and office bearers.'),
    ('informal_club', 3, 'Meeting resolution', 'Founding resolution confirming office bearers and operating rules.'),
    ('informal_club', 4, 'Address proof for club correspondence', 'Utility bill/rent agreement with NOC if the address is borrowed.'),
    ('society', 1, 'Name availability / name declaration', 'Proposed name and declaration that it does not violate local naming norms.'),
    ('society', 2, 'Memorandum of Association (MoA)', 'Signed MoA with objective clauses and subscriber details.'),
    ('society', 3, 'Rules & Regulations / By-laws', 'Operational by-laws for governance, elections, and member conduct.'),
    ('society', 4, 'Founding member list', 'Usually minimum 7 members with IDs, addresses, and signatures.'),
    ('society', 5, 'ID and address proofs of office bearers', 'PAN/Aadhaar/passport/voter ID and address proofs as required.'),
    ('society', 6, 'Registered office proof + NOC', 'Ownership proof or rental proof and no-objection certificate from owner.'),
    ('society', 7, 'Affidavits/declarations and fee challan', 'State-prescribed affidavits and registration fee payment evidence.'),
    ('public_charitable_trust', 1, 'Trust Deed', 'Signed trust deed on applicable stamp paper with objectives and trustee details.'),
    ('public_charitable_trust', 2, 'Settlor and trustee identity proofs', 'PAN/Aadhaar/passport and address proofs of all signatories.'),
    ('public_charitable_trust', 3, 'Trustee consent letters', 'Consent from trustees accepting responsibilities under the deed.'),
    ('public_charitable_trust', 4, 'Registered office proof + NOC', 'Property proof/rental agreement and NOC from owner.'),
    ('public_charitable_trust', 5, 'Witness details and signatures', 'Witness IDs and signatures for deed execution/registration.'),
    ('public_charitable_trust', 6, 'Registration application + fee receipt', 'State trust registration form and payment receipt/challan.'),
    ('public_charitable_trust', 7, 'PAN application details', 'Post-registration PAN process details for tax/financial operations.'),
    ('section8_company', 1, 'Digital Signature Certificates (DSC)', 'DSC for proposed directors/signatories for MCA filings.'),
    ('section8_company', 2, 'Director Identification Number (DIN)', 'DIN allotment for directors through SPICe+ flow.'),
    ('section8_company', 3, 'Name reservation details', 'RUN/SPICe+ Part A name reservation and object alignment.'),
    ('section8_company', 4, 'MoA and AoA', 'Charitable object-based MoA/AoA in MCA-prescribed formats.'),
    ('section8_company', 5, 'Director/subscriber KYC', 'PAN, address proof, photos, and declarations/consents.'),
    ('section8_company', 6, 'Registered office proof', 'Address proof documents and NOC for registered office.'),
    ('section8_company', 7, 'SPICe+ incorporation forms', 'SPICe+ Part B and linked forms filed on MCA portal.'),
    ('section8_company', 8, 'Incorporation fee payment proof', 'ROC/MCA fee payment receipt and generated acknowledgment.')
)
insert into public.club_registration_requirements
  (
    registration_type_id,
    state_code,
    state_name,
    document_name,
    document_details,
    sort_order
  )
select
  t.id,
  s.state_code,
  s.state_name,
  d.document_name,
  d.document_details,
  d.sort_order
from upserted_types t
join type_documents d on d.type_code = t.code
cross join india_states s
on conflict (registration_type_id, state_code, document_name)
do update set
  state_name = excluded.state_name,
  document_details = excluded.document_details,
  sort_order = excluded.sort_order;

alter table public.club_registration_types enable row level security;
alter table public.club_registration_requirements enable row level security;

drop policy if exists registration_types_select_authenticated on public.club_registration_types;
create policy registration_types_select_authenticated
on public.club_registration_types
for select
to authenticated
using (true);

drop policy if exists registration_requirements_select_authenticated on public.club_registration_requirements;
create policy registration_requirements_select_authenticated
on public.club_registration_requirements
for select
to authenticated
using (true);
