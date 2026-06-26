#!/usr/bin/env python3
"""
Carga 20 productos de demo, repartidos entre 5 dueños distintos (simulando
varios dispositivos), aprobados y asignados a 3 subastas de categoría 'comun'
para que sean visibles desde cualquier cuenta cliente recién aprobada.

Genera fotos placeholder con Pillow (no hay cámaras físicas para esto).

Uso: .venv/bin/python scripts/seed_demo_productos.py
"""
import base64
import io
import json
import urllib.error
import urllib.request
from datetime import date, timedelta

from PIL import Image, ImageDraw

BASE_URL = "http://localhost:8000"
PASSWORD = "Demo1234!"

DUENIOS = [
    {"nombre": "Casa de Antigüedades Roma", "documento": "90000001", "email": "duenio1.demo@netflux.com.ar"},
    {"nombre": "Galería Sur Coleccionables", "documento": "90000002", "email": "duenio2.demo@netflux.com.ar"},
    {"nombre": "Joyería Del Plata", "documento": "90000003", "email": "duenio3.demo@netflux.com.ar"},
    {"nombre": "Relojería Suiza BA", "documento": "90000004", "email": "duenio4.demo@netflux.com.ar"},
    {"nombre": "Arte & Legado", "documento": "90000005", "email": "duenio5.demo@netflux.com.ar"},
]

CATEGORIA_COLOR = {
    "relojes": (181, 136, 66),
    "arte": (106, 76, 156),
    "joyas": (190, 80, 120),
    "otros": (90, 110, 130),
}

PRODUCTOS = [
    ("Reloj Patek Philippe Nautilus", "relojes", "Reloj de oro, caja 40mm, correa de acero, año 2015.", "Comprado en Suiza en 2015, certificado original incluido.", 25000),
    ("Reloj Rolex Submariner", "relojes", "Acero inoxidable, bisel de cerámica negra, automático.", "Heredado de colección familiar, service reciente.", 14000),
    ("Reloj Omega Speedmaster", "relojes", "Cronógrafo manual, dial negro, vidrio hesalita.", "Comprado en boutique oficial en 2018.", 7500),
    ("Reloj de bolsillo IWC", "relojes", "Oro 18k, mecanismo a cuerda manual, circa 1920.", "Pieza de colección, restaurado por relojero certificado.", 9800),
    ("Pintura óleo paisaje rioplatense", "arte", "Óleo sobre lienzo, 80x60cm, firmado, circa 1950.", "Adquirida en remate de colección privada en 2009.", 6200),
    ("Escultura en bronce, figura femenina", "arte", "Bronce patinado, base de mármol, altura 45cm.", "Procedencia de taller reconocido, sin certificado formal.", 4300),
    ("Grabado litográfico numerado", "arte", "Litografía, edición limitada 12/100, enmarcada.", "Comprada en galería de arte en 2016, factura disponible.", 1800),
    ("Tapiz artesanal de gran formato", "arte", "Tapiz de lana tejido a mano, 2x1.5m, motivos geométricos.", "Adquirido en feria de artesanos regionales.", 2100),
    ("Anillo de oro con brillante central", "joyas", "Oro blanco 18k, brillante central 1.2ct, certificado GIA.", "Certificado GIA incluido, compra en joyería reconocida.", 11500),
    ("Collar de perlas cultivadas", "joyas", "Perlas cultivadas akoya, cierre de oro 18k.", "Heredado, sin certificado de origen.", 3200),
    ("Aros de esmeraldas y oro", "joyas", "Oro amarillo 18k, esmeraldas talla esmeralda.", "Comprados en joyería de la Ciudad Vieja, Montevideo.", 5400),
    ("Pulsera vintage de brillantes", "joyas", "Platino, brillantes talla antigua, circa 1960.", "Pieza de familia, tasación previa disponible.", 8700),
    ("Cámara fotográfica Leica vintage", "otros", "Leica M3, cuerpo cromado, funcionando, con estuche original.", "Comprada a coleccionista en 2012.", 3100),
    ("Set de plumas estilográficas Montblanc", "otros", "Tres unidades, edición limitada, estuche de madera.", "Compradas en boutique oficial, facturas disponibles.", 2600),
    ("Mueble vitrina estilo francés", "otros", "Madera de roble, vidrios biselados, circa 1930.", "Restaurada profesionalmente en 2020.", 1900),
    ("Colección de monedas de plata", "otros", "40 monedas de plata, distintas épocas, álbum incluido.", "Colección armada durante 20 años por el dueño.", 2400),
    ("Reloj Cartier Tank", "relojes", "Acero y oro, correa de cuero, mecanismo a cuarzo.", "Comprado en 2019, con caja y garantía.", 6800),
    ("Cuadro acuarela escena urbana", "arte", "Acuarela sobre papel, 50x40cm, firmada.", "Adquirida directamente al artista en 2011.", 950),
    ("Gargantilla de oro con zafiros", "joyas", "Oro amarillo 18k, zafiros naturales engarzados.", "Certificado de gemología incluido.", 7200),
    ("Máquina de escribir Underwood antigua", "otros", "Funcionando, teclas originales, circa 1925.", "Restaurada, perteneció a estudio de abogados.", 1400),
]

SUBASTAS = [
    {"dias": 15, "hora": "15:00:00", "ubicacion": "Depósito Central"},
    {"dias": 18, "hora": "17:30:00", "ubicacion": "Sala de Subastas Norte"},
    {"dias": 22, "hora": "19:00:00", "ubicacion": "Depósito Norte"},
]


def _request(method: str, path: str, body: dict | None = None, token: str | None = None) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(f"{BASE_URL}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as res:
            return json.loads(res.read())
    except urllib.error.HTTPError as e:
        detail = json.loads(e.read()).get("detail", "")
        raise RuntimeError(f"{method} {path} -> {e.code}: {detail}")


def _generar_foto_base64(titulo: str, categoria: str, indice: int) -> str:
    color = CATEGORIA_COLOR.get(categoria, (120, 120, 120))
    img = Image.new("RGB", (640, 480), color=color)
    draw = ImageDraw.Draw(img)
    draw.rectangle([20, 20, 620, 460], outline=(255, 255, 255), width=3)
    draw.text((40, 200), titulo[:30], fill=(255, 255, 255))
    draw.text((40, 230), f"Foto {indice}", fill=(255, 255, 255))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=70)
    return base64.b64encode(buf.getvalue()).decode()


def _asegurar_duenio(persona: dict) -> str:
    try:
        login = _request("POST", "/auth/login", {"email": persona["email"], "password": PASSWORD})
        return login["access_token"]
    except RuntimeError:
        pass

    _request("POST", "/auth/registro/etapa1", {
        "nombre": persona["nombre"], "documento": persona["documento"], "email": persona["email"],
    })
    aprob = _request("POST", "/admin/aprobar", {"email": persona["email"]})
    _request("POST", f"/auth/activar/{aprob['token']}", {"nueva_password": PASSWORD})
    login = _request("POST", "/auth/login", {"email": persona["email"], "password": PASSWORD})
    return login["access_token"]


def main() -> None:
    print("1) Asegurando 5 cuentas dueño...")
    tokens = [_asegurar_duenio(p) for p in DUENIOS]
    for p, token in zip(DUENIOS, tokens):
        _request(
            "POST", "/duenio/cuenta-cobro",
            {"datos_ficticios": f"CBU-DEMO-{p['documento']}", "moneda": "ARS"},
            token=token,
        )
        print(f"   - {p['email']}")

    print("2) Creando subastas...")
    subasta_ids = []
    for sub in SUBASTAS:
        fecha = (date.today() + timedelta(days=sub["dias"])).isoformat()
        resp = _request(
            "POST", "/subastas",
            {"fecha": fecha, "hora": sub["hora"], "categoria": "comun", "ubicacion": sub["ubicacion"]},
            token=tokens[0],
        )
        subasta_ids.append(resp["identificador"])
        print(f"   - Subasta #{resp['identificador']} ({fecha} {sub['hora']}, {sub['ubicacion']})")

    print(f"3) Cargando {len(PRODUCTOS)} productos...")
    for i, (titulo, categoria, descripcion, procedencia, valor) in enumerate(PRODUCTOS):
        token = tokens[i % len(tokens)]
        subasta_id = subasta_ids[i % len(subasta_ids)]

        fotos = [_generar_foto_base64(titulo, categoria, n + 1) for n in range(4)]

        creado = _request(
            "POST", "/duenio/productos",
            {
                "titulo": titulo,
                "categoria": categoria,
                "descripcionCompleta": descripcion,
                "procedencia": procedencia,
                "valor_estimado": valor,
                "fotos": fotos,
            },
            token=token,
        )
        producto_id = creado["identificador"]

        _request(
            "PATCH", f"/productos/{producto_id}/revisar",
            {"aprobado": True, "descripcion_catalogo": f"{titulo} — pieza verificada y catalogada."},
        )

        precio_base = round(valor * 0.8, 2)
        comision = round(max(valor * 0.05, 1.0), 2)
        _request(
            "POST", f"/productos/{producto_id}/asignar-subasta",
            {"subasta_id": subasta_id, "precio_base": precio_base, "comision": comision},
        )

        print(f"   [{i + 1:02d}/20] #{producto_id} {titulo} -> subasta #{subasta_id}")

    print("Listo. 20 productos cargados, aprobados y asignados.")


if __name__ == "__main__":
    main()
