#!/usr/bin/env python3
"""
Inserta los países (solo numero + nombre) en la tabla paises si no existen.
Las columnas NOT NULL del esquema (capital, nacionalidad, idiomas) se rellenan
con string vacío porque el esquema de cátedra es intocable.
Uso: .venv/bin/python scripts/seed_paises.py
"""
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.database import get_connection

PAISES = [
    (32,  "Argentina"),
    (68,  "Bolivia"),
    (76,  "Brasil"),
    (152, "Chile"),
    (170, "Colombia"),
    (188, "Costa Rica"),
    (192, "Cuba"),
    (218, "Ecuador"),
    (222, "El Salvador"),
    (320, "Guatemala"),
    (340, "Honduras"),
    (484, "México"),
    (558, "Nicaragua"),
    (591, "Panamá"),
    (600, "Paraguay"),
    (604, "Perú"),
    (214, "República Dominicana"),
    (858, "Uruguay"),
    (862, "Venezuela"),
    (724, "España"),
    (380, "Italia"),
    (276, "Alemania"),
    (250, "Francia"),
    (826, "Reino Unido"),
    (840, "Estados Unidos"),
    (124, "Canadá"),
    (392, "Japón"),
    (156, "China"),
    (356, "India"),
    (643, "Rusia"),
]


def main() -> None:
    conn = get_connection()
    cursor = conn.cursor()
    inserted = 0
    skipped = 0

    for numero, nombre in PAISES:
        cursor.execute("SELECT 1 FROM paises WHERE numero = ?", numero)
        if cursor.fetchone():
            skipped += 1
            continue
        cursor.execute(
            "INSERT INTO paises (numero, nombre, capital, nacionalidad, idiomas) VALUES (?, ?, '', '', '')",
            numero, nombre,
        )
        inserted += 1

    conn.commit()
    conn.close()
    print(f"✅ {inserted} países insertados, {skipped} ya existían.")


if __name__ == "__main__":
    main()
