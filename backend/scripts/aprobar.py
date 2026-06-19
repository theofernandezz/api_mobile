#!/usr/bin/env python3
"""
Aprueba un usuario pendiente y envía el email de activación.
Uso: .venv/bin/python scripts/aprobar.py --email EMAIL
"""
import argparse
import json
import urllib.request
import urllib.error


def main() -> None:
    parser = argparse.ArgumentParser(description="Aprobar usuario pendiente")
    parser.add_argument("--email", required=True, help="Email del usuario a aprobar")
    args = parser.parse_args()

    payload = json.dumps({"email": args.email}).encode()
    req = urllib.request.Request(
        "http://localhost:8000/admin/aprobar",
        data=payload,
        headers={"Content-Type": "application/json"},
    )

    try:
        with urllib.request.urlopen(req) as res:
            data = json.loads(res.read())
            print(f"✅ {data['mensaje']}")
    except urllib.error.HTTPError as e:
        body = json.loads(e.read())
        print(f"❌ Error {e.code}: {body.get('detail', 'Error desconocido')}")
    except urllib.error.URLError as e:
        print(f"❌ No se pudo conectar al backend: {e.reason}")
        print("   Asegurate de que el backend esté corriendo en http://localhost:8000")


if __name__ == "__main__":
    main()
