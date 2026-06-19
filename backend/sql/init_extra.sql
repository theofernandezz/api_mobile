-- Nueva tabla para almacenar el pais_id durante el registro pendiente.
-- personas no tiene numeroPais; clientes requiere verificador (empleado NOT NULL)
-- que no existe en etapa 1, por eso se guarda aquí hasta que un empleado apruebe.
IF OBJECT_ID('solicitudes_registro', 'U') IS NULL
BEGIN
    CREATE TABLE solicitudes_registro (
        persona_id INT NOT NULL,
        pais_id    INT NULL,
        CONSTRAINT pk_solicitudes_registro PRIMARY KEY (persona_id),
        CONSTRAINT fk_solicitudes_personas FOREIGN KEY (persona_id) REFERENCES personas(identificador),
        CONSTRAINT fk_solicitudes_paises   FOREIGN KEY (pais_id)    REFERENCES paises(numero)
    )
END
GO

IF OBJECT_ID('fotos_dni', 'U') IS NULL
BEGIN
    CREATE TABLE fotos_dni (
        identificador INT IDENTITY(1,1) NOT NULL,
        persona_id    INT NOT NULL,
        tipo          VARCHAR(10) NOT NULL CHECK (tipo IN ('frontal', 'dorso')),
        foto          VARBINARY(MAX) NOT NULL,
        CONSTRAINT pk_fotos_dni PRIMARY KEY (identificador),
        CONSTRAINT fk_fotos_personas FOREIGN KEY (persona_id) REFERENCES personas(identificador)
    )
END
GO

IF OBJECT_ID('tokens_activacion', 'U') IS NULL
BEGIN
    CREATE TABLE tokens_activacion (
        identificador INT IDENTITY(1,1) NOT NULL,
        persona_id    INT NOT NULL,
        token         VARCHAR(100) NOT NULL,
        usado         BIT NOT NULL DEFAULT 0,
        expira        DATETIME NOT NULL,
        CONSTRAINT pk_tokens_activacion PRIMARY KEY (identificador),
        CONSTRAINT uq_tokens_activacion_token UNIQUE (token),
        CONSTRAINT fk_tokens_personas FOREIGN KEY (persona_id) REFERENCES personas(identificador)
    )
END
GO
