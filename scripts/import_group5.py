#!/usr/bin/env python3
"""Import Group 5 workbook data and provision player/supervisor accounts."""

from __future__ import annotations

import argparse
import json
import os
import secrets
from pathlib import Path
from typing import Any

import requests
from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_WORKBOOK = ROOT / "بيانات دوري مدارس WE 2026-2027 - الملف المجمع.xlsx"
DEFAULT_CREDENTIALS = ROOT / "scripts" / "generated-credentials" / "group5-accounts.json"

SHEETS = {
    "الغربية": "gharbiya",
    "الدقهلية": "dakahlia",
    "كفر الشيخ": "kafr-el-sheikh",
    "المنوفية": "menoufia",
    "البحيرة": "behira",
}

SPORTS = {
    "football_boys": {"rows": range(7, 17), "team_name": "كرة القدم (بنين)"},
    "volleyball_girls": {"rows": range(24, 34), "team_name": "الكرة الطائرة (بنات)"},
}

STAFF_ROWS = {
    "football_boys": range(19, 21),
    "volleyball_girls": range(36, 38),
}


def parse_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip("'\"")
    return values


def env_value(key: str, file_values: dict[str, str]) -> str:
    return os.environ.get(key) or file_values.get(key) or ""


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def normalize_national_id(value: Any) -> str:
    text = clean_text(value)
    if not text:
        return ""
    if "." in text:
        text = text.split(".", 1)[0]
    return text.zfill(14)


def normalize_phone(value: Any) -> str:
    text = clean_text(value)
    if not text:
        return ""
    if "." in text:
        text = text.split(".", 1)[0]
    return ("0" + text) if len(text) == 10 else text


def member_email(governorate_slug: str, member_type: str, national_id: str) -> str:
    return f"group5.{governorate_slug}.{member_type}.{national_id}@example.com"


def load_workbook_data(workbook_path: Path) -> tuple[list[dict[str, Any]], list[str]]:
    workbook = load_workbook(workbook_path, data_only=True)
    schools: list[dict[str, Any]] = []
    missing_sheets: list[str] = []

    for governorate, governorate_slug in SHEETS.items():
        if governorate not in workbook.sheetnames:
            missing_sheets.append(governorate)
            continue

        sheet = workbook[governorate]
        school = {
            "governorate_name": governorate,
            "governorate_slug": governorate_slug,
            "school_title": clean_text(sheet["B2"].value) or f"مدرسة WE للتكنولوجيا التطبيقية — {governorate}",
            "participants": [],
            "staff": [],
        }

        for sport, sport_data in SPORTS.items():
            team_name = f"{sport_data['team_name']} — {governorate}"
            for row_number in sport_data["rows"]:
                full_name = clean_text(sheet.cell(row_number, 2).value)
                national_id = normalize_national_id(sheet.cell(row_number, 3).value)
                if not full_name or not national_id:
                    continue
                school["participants"].append(
                    {
                        "member_key": f"group5:{governorate}:{national_id}",
                        "member_type": "participant",
                        "full_name": full_name,
                        "national_id": national_id,
                        "phone": normalize_phone(sheet.cell(row_number, 4).value),
                        "position_or_role": clean_text(sheet.cell(row_number, 5).value),
                        "grade_level": clean_text(sheet.cell(row_number, 6).value),
                        "parent_consent": clean_text(sheet.cell(row_number, 7).value) == "نعم",
                        "seq_no": int(sheet.cell(row_number, 1).value or 0),
                        "sport": sport,
                        "team_name": team_name,
                    }
                )

        staff_by_national_id: dict[str, dict[str, Any]] = {}
        for sport, rows in STAFF_ROWS.items():
            for row_number in rows:
                full_name = clean_text(sheet.cell(row_number, 3).value)
                national_id = normalize_national_id(sheet.cell(row_number, 4).value)
                if not full_name or not national_id:
                    continue
                existing = staff_by_national_id.get(national_id)
                if existing:
                    if sport not in existing["sports_covered"]:
                        existing["sports_covered"].append(sport)
                    continue
                staff_by_national_id[national_id] = {
                    "member_key": f"group5:{governorate}:staff:{national_id}",
                    "member_type": "staff",
                    "full_name": full_name,
                    "national_id": national_id,
                    "phone": normalize_phone(sheet.cell(row_number, 5).value),
                    "role_title": clean_text(sheet.cell(row_number, 2).value),
                    "sports_covered": [sport],
                }
        school["staff"] = list(staff_by_national_id.values())
        schools.append(school)

    return schools, missing_sheets


def create_credentials(
    schools: list[dict[str, Any]],
    credentials_path: Path,
) -> tuple[dict[str, Any], dict[str, dict[str, Any]]]:
    if credentials_path.exists():
        document = json.loads(credentials_path.read_text(encoding="utf-8"))
    else:
        document = {"workbook": DEFAULT_WORKBOOK.name, "accounts": []}

    by_key = {entry["member_key"]: entry for entry in document.get("accounts", [])}
    for school in schools:
        for member in school["participants"] + school["staff"]:
            key = member["member_key"]
            if key not in by_key:
                role = "player" if member["member_type"] == "participant" else "supervisor"
                entry = {
                    "member_key": key,
                    "email": member_email(school["governorate_slug"], role, member["national_id"]),
                    "password": secrets.token_urlsafe(18),
                    "role": role,
                    "school": school["governorate_name"],
                    "member_name": member["full_name"],
                    "member_national_id": member["national_id"],
                    "member_type": member["member_type"],
                    "database_id": None,
                    "school_id": None,
                    "team_id": None,
                    "profile_id": None,
                }
                document["accounts"].append(entry)
                by_key[key] = entry

    credentials_path.parent.mkdir(parents=True, exist_ok=True)
    credentials_path.write_text(
        json.dumps(document, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    try:
        os.chmod(credentials_path, 0o600)
    except OSError:
        pass
    return document, by_key


class SupabaseApi:
    def __init__(self, url: str, anon_key: str, access_token: str = "") -> None:
        self.url = url.rstrip("/")
        self.anon_key = anon_key
        self.access_token = access_token

    def headers(self, authenticated: bool = False) -> dict[str, str]:
        headers = {
            "apikey": self.anon_key,
            "Content-Type": "application/json",
        }
        if authenticated:
            headers["Authorization"] = f"Bearer {self.access_token}"
        return headers

    def authenticate(self, email: str, password: str) -> None:
        response = requests.post(
            f"{self.url}/auth/v1/token?grant_type=password",
            headers=self.headers(),
            json={"email": email, "password": password},
            timeout=30,
        )
        response.raise_for_status()
        self.access_token = response.json()["access_token"]

    def rest(
        self,
        method: str,
        table: str,
        *,
        params: dict[str, str] | None = None,
        body: Any = None,
    ) -> Any:
        response = requests.request(
            method,
            f"{self.url}/rest/v1/{table}",
            headers={
                **self.headers(authenticated=True),
                "Prefer": "resolution=merge-duplicates,return=representation",
            },
            params=params,
            json=body,
            timeout=60,
        )
        response.raise_for_status()
        return response.json()

    def invoke_create_account(self, body: dict[str, Any]) -> dict[str, Any]:
        response = requests.post(
            f"{self.url}/functions/v1/create-user-account",
            headers=self.headers(authenticated=True),
            json=body,
            timeout=60,
        )
        response.raise_for_status()
        return response.json()


def upsert(api: SupabaseApi, table: str, on_conflict: str, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not rows:
        return []
    return api.rest(
        "POST",
        table,
        params={"on_conflict": on_conflict},
        body=rows,
    )


def import_to_supabase(
    api: SupabaseApi,
    schools: list[dict[str, Any]],
    credentials_document: dict[str, Any],
    credentials_path: Path,
) -> None:
    by_key = {entry["member_key"]: entry for entry in credentials_document["accounts"]}

    school_rows = [
        {
            "group_number": 5,
            "venue_name": "ملعب الغربية",
            "governorate_name": school["governorate_name"],
            "school_title": school["school_title"],
            "data_status": "submitted",
        }
        for school in schools
    ]
    imported_schools = upsert(api, "schools", "governorate_name", school_rows)
    school_ids = {row["governorate_name"]: row["id"] for row in imported_schools}

    team_rows = []
    for school in schools:
        school_id = school_ids[school["governorate_name"]]
        for sport in SPORTS:
            team_rows.append(
                {
                    "school_id": school_id,
                    "sport": sport,
                    "team_name": f"{SPORTS[sport]['team_name']} — {school['governorate_name']}",
                }
            )
    imported_teams = upsert(api, "teams", "school_id,sport", team_rows)
    team_ids = {
        (row["school_id"], row["sport"]): row["id"]
        for row in imported_teams
    }

    participant_rows = []
    participant_members: dict[str, dict[str, Any]] = {}
    for school in schools:
        school_id = school_ids[school["governorate_name"]]
        for member in school["participants"]:
            team_id = team_ids[(school_id, member["sport"])]
            participant_rows.append(
                {
                    "school_id": school_id,
                    "team_id": team_id,
                    "sport": member["sport"],
                    "seq_no": member["seq_no"],
                    "full_name": member["full_name"],
                    "national_id": member["national_id"],
                    "phone": member["phone"] or None,
                    "position_or_role": member["position_or_role"] or None,
                    "grade_level": member["grade_level"] or None,
                    "parent_consent": member["parent_consent"],
                    "notes": None,
                }
            )
            participant_members[member["member_key"]] = member

    imported_participants = upsert(api, "participants", "national_id", participant_rows)
    participant_ids = {row["national_id"]: row["id"] for row in imported_participants}

    staff_rows = []
    for school in schools:
        school_id = school_ids[school["governorate_name"]]
        for member in school["staff"]:
            staff_rows.append(
                {
                    "school_id": school_id,
                    "full_name": member["full_name"],
                    "national_id": member["national_id"],
                    "phone": member["phone"] or None,
                    "role_title": member["role_title"],
                    "sports_covered": member["sports_covered"],
                }
            )
    imported_staff = upsert(api, "staff_members", "national_id", staff_rows)
    staff_ids = {row["national_id"]: row["id"] for row in imported_staff}

    for school in schools:
        school_id = school_ids[school["governorate_name"]]
        for member in school["participants"]:
            entry = by_key[member["member_key"]]
            entry["school_id"] = school_id
            entry["team_id"] = team_ids[(school_id, member["sport"])]
            entry["database_id"] = participant_ids[member["national_id"]]
        for member in school["staff"]:
            entry = by_key[member["member_key"]]
            entry["school_id"] = school_id
            entry["database_id"] = staff_ids[member["national_id"]]

    credentials_path.write_text(
        json.dumps(credentials_document, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    for entry in credentials_document["accounts"]:
        if entry["profile_id"]:
            continue
        params = (
            {"participant_id": f"eq.{entry['database_id']}"}
            if entry["member_type"] == "participant"
            else {"staff_id": f"eq.{entry['database_id']}"}
        )
        existing_profiles = api.rest("GET", "profiles", params=params)
        if existing_profiles:
            entry["profile_id"] = existing_profiles[0]["id"]
            credentials_path.write_text(
                json.dumps(credentials_document, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            continue

        body = {
            "email": entry["email"],
            "password": entry["password"],
            "full_name": entry["member_name"],
            "role": entry["role"],
            "school_id": entry["school_id"],
        }
        if entry["member_type"] == "participant":
            body["participant_id"] = entry["database_id"]
        else:
            body["staff_id"] = entry["database_id"]

        result = api.invoke_create_account(body)
        entry["profile_id"] = result["user"]["profile"]["id"]
        credentials_path.write_text(
            json.dumps(credentials_document, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--workbook", type=Path, default=DEFAULT_WORKBOOK)
    parser.add_argument("--credentials", type=Path, default=DEFAULT_CREDENTIALS)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    schools, missing_sheets = load_workbook_data(args.workbook)
    credentials_document, _ = create_credentials(schools, args.credentials)
    print(f"Parsed {sum(len(s['participants']) for s in schools)} participants")
    print(f"Parsed {sum(len(s['staff']) for s in schools)} unique staff members")
    print(f"Prepared {len(credentials_document['accounts'])} account mappings")
    if missing_sheets:
        print("Skipped sheets not yet present: " + ", ".join(missing_sheets))

    if args.dry_run:
        print(f"Dry run complete. Credentials saved to {args.credentials}")
        return

    file_values = parse_env_file(ROOT / ".env.local")
    supabase_url = env_value("VITE_SUPABASE_URL", file_values)
    anon_key = env_value("VITE_SUPABASE_ANON_KEY", file_values)
    head_ops_email = env_value("HEAD_OPS_EMAIL", file_values)
    head_ops_password = env_value("HEAD_OPS_PASSWORD", file_values)
    if not all([supabase_url, anon_key, head_ops_email, head_ops_password]):
        raise SystemExit(
            "Missing Supabase or HEAD_OPS credentials. "
            "Set HEAD_OPS_EMAIL and HEAD_OPS_PASSWORD in the environment or .env.local."
        )

    api = SupabaseApi(supabase_url, anon_key)
    api.authenticate(head_ops_email, head_ops_password)
    import_to_supabase(api, schools, credentials_document, args.credentials)
    print("Group 5 import and account provisioning complete.")


if __name__ == "__main__":
    main()
