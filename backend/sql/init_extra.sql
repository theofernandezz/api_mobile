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

-- Medios de pago de un cliente (no se guarda info real de cuenta/tarjeta).
-- Tipos según la consigna: cuenta_bancaria (con fondos reservados), tarjeta
-- (nacional o internacional) y cheque_certificado (el único con tope de garantía).
-- No alcanza con que el cliente lo cargue: la empresa lo tiene que verificar antes
-- de que sirva para pujar (estado pendiente/verificado/rechazado, mismo patrón que
-- revisiones_producto). Si ya existía con el esquema viejo (sin columna 'estado'),
-- se recrea: es una tabla propia sin datos reales todavía, no de cátedra.
IF OBJECT_ID('mediosDePago', 'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'mediosDePago' AND COLUMN_NAME = 'estado')
BEGIN
    DROP TABLE mediosDePago;
END
GO

IF OBJECT_ID('mediosDePago', 'U') IS NULL
BEGIN
    CREATE TABLE mediosDePago (
        identificador  INT IDENTITY(1,1) NOT NULL,
        cliente        INT NOT NULL,
        tipo           VARCHAR(20) NOT NULL CHECK (tipo IN ('cuenta_bancaria', 'tarjeta', 'cheque_certificado')),
        moneda         VARCHAR(5) NOT NULL CHECK (moneda IN ('ARS', 'USD')) DEFAULT 'ARS',
        datosFicticios VARCHAR(50) NOT NULL,
        montoGarantia  DECIMAL(12, 2) NULL,
        estado         VARCHAR(20) NOT NULL CHECK (estado IN ('pendiente', 'verificado', 'rechazado')) DEFAULT 'pendiente',
        motivoRechazo  VARCHAR(500) NULL,
        CONSTRAINT pk_mediosDePago PRIMARY KEY (identificador),
        CONSTRAINT fk_mediosDePago_clientes FOREIGN KEY (cliente) REFERENCES clientes(identificador)
    )
END
GO

-- Cuenta del dueño para cobrar el producido de la venta (puede ser del exterior).
-- La consigna exige declararla antes de que la subasta empiece: se valida al
-- asignar el producto a una subasta (productos.py:asignar_subasta).
IF OBJECT_ID('cuenta_cobro_duenio', 'U') IS NULL
BEGIN
    CREATE TABLE cuenta_cobro_duenio (
        duenio         INT NOT NULL,
        datosFicticios VARCHAR(50) NOT NULL,
        moneda         VARCHAR(5) NOT NULL CHECK (moneda IN ('ARS', 'USD')) DEFAULT 'ARS',
        pais           VARCHAR(100) NULL,
        CONSTRAINT pk_cuenta_cobro_duenio PRIMARY KEY (duenio),
        CONSTRAINT fk_cuenta_cobro_duenio_duenios FOREIGN KEY (duenio) REFERENCES duenios(identificador)
    )
END
GO

-- Moneda de la subasta. subastas es de cátedra y no tiene este campo; si es 'USD'
-- pujos.py exige que el cliente tenga un medio de pago verificado en dólares.
IF OBJECT_ID('subasta_moneda', 'U') IS NULL
BEGIN
    CREATE TABLE subasta_moneda (
        subasta INT NOT NULL,
        moneda  VARCHAR(5) NOT NULL CHECK (moneda IN ('ARS', 'USD')) DEFAULT 'ARS',
        CONSTRAINT pk_subasta_moneda PRIMARY KEY (subasta),
        CONSTRAINT fk_subasta_moneda_subastas FOREIGN KEY (subasta) REFERENCES subastas(identificador)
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

-- Resultado real de la inspección de un producto. productos.disponible solo tiene
-- 'si'/'no', así que no alcanza para distinguir "pendiente" de "rechazado", y no
-- existe ningún campo para el motivo de rechazo.
IF OBJECT_ID('revisiones_producto', 'U') IS NULL
BEGIN
    CREATE TABLE revisiones_producto (
        identificador  INT IDENTITY(1,1) NOT NULL,
        producto       INT NOT NULL,
        aprobado       BIT NOT NULL,
        motivoRechazo  VARCHAR(500) NULL,
        fecha          DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT pk_revisiones_producto PRIMARY KEY (identificador),
        CONSTRAINT uq_revisiones_producto_producto UNIQUE (producto),
        CONSTRAINT fk_revisiones_producto_productos FOREIGN KEY (producto) REFERENCES productos(identificador)
    )
END
GO

-- Dónde está guardado físicamente el bien aceptado. sectores es una tabla de cátedra
-- sin ningún FK que la use todavía.
IF OBJECT_ID('producto_sector', 'U') IS NULL
BEGIN
    CREATE TABLE producto_sector (
        producto INT NOT NULL,
        sector   INT NOT NULL,
        CONSTRAINT pk_producto_sector PRIMARY KEY (producto),
        CONSTRAINT fk_producto_sector_productos FOREIGN KEY (producto) REFERENCES productos(identificador),
        CONSTRAINT fk_producto_sector_sectores  FOREIGN KEY (sector)   REFERENCES sectores(identificador)
    )
END
GO

-- Sectores de depósito de ejemplo (la tabla de cátedra existe pero nadie la pobló).
IF NOT EXISTS (SELECT 1 FROM sectores)
BEGIN
    INSERT INTO sectores (nombreSector, codigoSector) VALUES
        ('Depósito Central', 'DEP-A'),
        ('Depósito Norte', 'DEP-B'),
        ('Sala de Subastas', 'SALA-1');
END
GO

-- Datos del producto que no existen en el esquema de cátedra: título separado,
-- categoría del bien (no confundir con subastas.categoria, que es el nivel de
-- la subasta), procedencia/historia, valor estimado por el dueño y certificado
-- de autenticidad opcional.
IF OBJECT_ID('detalle_producto', 'U') IS NULL
BEGIN
    CREATE TABLE detalle_producto (
        producto      INT NOT NULL,
        titulo        VARCHAR(150) NOT NULL,
        categoria     VARCHAR(20) NOT NULL CHECK (categoria IN ('relojes', 'arte', 'joyas', 'otros')),
        procedencia   VARCHAR(1000) NULL,
        valorEstimado DECIMAL(12, 2) NULL,
        documento     VARBINARY(MAX) NULL,
        CONSTRAINT pk_detalle_producto PRIMARY KEY (producto),
        CONSTRAINT fk_detalle_producto_productos FOREIGN KEY (producto) REFERENCES productos(identificador)
    )
END
GO

-- Hora real de cierre de la puja por ítem. Sin esto un item quedaba abierto para
-- siempre (subastado solo se podía setear a mano, nada lo cerraba automáticamente).
IF OBJECT_ID('item_cierre', 'U') IS NULL
BEGIN
    CREATE TABLE item_cierre (
        item   INT NOT NULL,
        cierre DATETIME NOT NULL,
        CONSTRAINT pk_item_cierre PRIMARY KEY (item),
        CONSTRAINT fk_item_cierre_itemsCatalogo FOREIGN KEY (item) REFERENCES itemsCatalogo(identificador)
    )
END
GO

-- Multa por incumplimiento de pago tras ganar una subasta: 10% del importe ganado,
-- con 72hs para abonarla. Etapa 2 (derivación judicial) queda fuera del alcance de
-- la app por consigna explícita, no se modela. Etapa 3 (bloqueo total) tampoco
-- necesita una columna propia: ya existe personas.estado ('activo'/'incativo' — sic,
-- es un typo del esquema de cátedra, no nuestro) y basta con setearlo ahí.
-- No hay pasarela de pago real, así que el incumplimiento se marca manualmente
-- (simulando lo que en producción dispararía un timeout de pago no recibido).
IF OBJECT_ID('multas', 'U') IS NOT NULL
   AND EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'multas' AND COLUMN_NAME = 'judicializado')
BEGIN
    DECLARE @default_name NVARCHAR(200);
    SELECT @default_name = dc.name
    FROM   sys.default_constraints dc
    JOIN   sys.columns c ON c.default_object_id = dc.object_id
    WHERE  dc.parent_object_id = OBJECT_ID('multas') AND c.name = 'judicializado';

    IF @default_name IS NOT NULL
        EXEC('ALTER TABLE multas DROP CONSTRAINT ' + @default_name);

    ALTER TABLE multas DROP COLUMN judicializado;
END
GO

IF OBJECT_ID('multas', 'U') IS NULL
BEGIN
    CREATE TABLE multas (
        identificador    INT IDENTITY(1,1) NOT NULL,
        registroSubasta  INT NOT NULL,
        cliente          INT NOT NULL,
        importe          DECIMAL(12, 2) NOT NULL,
        fechaGenerada    DATETIME NOT NULL DEFAULT GETDATE(),
        fechaLimite      DATETIME NOT NULL,
        pagada           BIT NOT NULL DEFAULT 0,
        CONSTRAINT pk_multas PRIMARY KEY (identificador),
        CONSTRAINT uq_multas_registroSubasta UNIQUE (registroSubasta),
        CONSTRAINT fk_multas_registroDeSubasta FOREIGN KEY (registroSubasta) REFERENCES registroDeSubasta(identificador),
        CONSTRAINT fk_multas_clientes FOREIGN KEY (cliente) REFERENCES clientes(identificador)
    )
END
GO
