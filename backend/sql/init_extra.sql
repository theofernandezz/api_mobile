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

-- clientes.verificador y duenios.verificador son NOT NULL en el esquema de cátedra
-- (FK a empleados). Esta app no modela empleados reales: la verificación la simula
-- un servicio externo. Esta fila fija representa ese servicio y es el único valor
-- usado como verificador en las altas automáticas de clientes/duenios.
IF NOT EXISTS (SELECT 1 FROM personas WHERE documento = 'SYSTEM-VERIFICADOR')
BEGIN
    DECLARE @persona_id INT;

    INSERT INTO personas (documento, nombre, direccion, estado)
    VALUES ('SYSTEM-VERIFICADOR', 'Verificación Automática (Servicio Externo)', NULL, 'activo');

    SET @persona_id = SCOPE_IDENTITY();

    INSERT INTO empleados (identificador, cargo, sector)
    VALUES (@persona_id, 'Verificador Automático', NULL);
END
GO

-- Medios de pago simulados de un cliente (no se guarda info real de tarjeta).
IF OBJECT_ID('mediosDePago', 'U') IS NULL
BEGIN
    CREATE TABLE mediosDePago (
        identificador  INT IDENTITY(1,1) NOT NULL,
        cliente        INT NOT NULL,
        tipo           VARCHAR(20) NOT NULL CHECK (tipo IN ('tarjeta', 'transferencia')),
        datosFicticios VARCHAR(50) NOT NULL,
        CONSTRAINT pk_mediosDePago PRIMARY KEY (identificador),
        CONSTRAINT fk_mediosDePago_clientes FOREIGN KEY (cliente) REFERENCES clientes(identificador)
    )
END
GO

-- Registro de que el dueño aceptó la declaración legal de origen al cargar el producto.
IF OBJECT_ID('declaracionOrigen', 'U') IS NULL
BEGIN
    CREATE TABLE declaracionOrigen (
        producto INT NOT NULL,
        aceptado BIT NOT NULL,
        fecha    DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT pk_declaracionOrigen PRIMARY KEY (producto),
        CONSTRAINT fk_declaracionOrigen_productos FOREIGN KEY (producto) REFERENCES productos(identificador)
    )
END
GO
