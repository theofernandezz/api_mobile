import resend

from ..config import settings


def send_activation_email(to_email: str, nombre: str, link: str) -> None:
    resend.api_key = settings.resend_api_key
    resend.Emails.send({
        "from": settings.email_from,
        "to": to_email,
        "subject": "Tu acceso a Subastas fue habilitado ✅",
        "html": f"""
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
          <h2 style="color:#1d4ed8;margin-bottom:8px;">¡Hola, {nombre}!</h2>
          <p style="color:#374151;line-height:1.6;">
            Tu solicitud de acceso fue <strong>aprobada</strong>.
            Hacé clic en el botón para crear tu contraseña e ingresar al sistema.
          </p>
          <a href="{link}"
             style="display:inline-block;background:#1d4ed8;color:#fff;padding:14px 28px;
                    border-radius:10px;text-decoration:none;font-weight:700;
                    font-size:15px;margin:20px 0;">
            Crear mi contraseña →
          </a>
          <p style="color:#9ca3af;font-size:13px;margin-top:24px;">
            Este link es válido por 24 horas. Si no solicitaste acceso, podés ignorar este email.
          </p>
        </div>
        """,
    })
