import { drizzle } from "drizzle-orm/neon-serverless";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import * as schema from "@shared/schema";
import bcrypt from "bcrypt";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function seed() {
  console.log("Starting database seed...");

  // 1. Create document types if they don't exist
  const existingTypes = await db.select().from(schema.documentTypes);
  
  if (existingTypes.length === 0) {
    console.log("Creating document types...");
    
    const documentTypesData = [
      {
        slug: "boardingPass",
        label: "Boarding Pass",
        solicitar: "SOLICITAR PASE DE ABORDAR",
      },
      {
        slug: "bookingConfirmation",
        label: "Booking Confirmation",
        solicitar: "SOLICITAR CONFIRMACIÓN DE RESERVA",
      },
      {
        slug: "paymentMethod",
        label: "Payment Method",
        solicitar: "SOLICITAR MÉTODO DE PAGO",
      },
    ];

    for (const docType of documentTypesData) {
      await db.insert(schema.documentTypes).values(docType);
    }
    
    console.log("Document types created.");
  } else {
    console.log("Document types already exist.");
  }

  // 2. Get document types for seeding wrong options
  const docTypes = await db.select().from(schema.documentTypes);
  const boardingPassType = docTypes.find((dt) => dt.slug === "boardingPass");
  const bookingConfType = docTypes.find((dt) => dt.slug === "bookingConfirmation");
  const paymentMethodType = docTypes.find((dt) => dt.slug === "paymentMethod");

  // 3. Seed initial wrong document options (from original hardcoded data)
  const existingOptions = await db.select().from(schema.wrongDocumentOptions);
  
  if (existingOptions.length === 0 && boardingPassType && bookingConfType && paymentMethodType) {
    console.log("Seeding wrong document options...");

    const wrongOptions = [
      // Boarding Pass options
      {
        documentTypeId: boardingPassType.id,
        label: "ITINERARIO DE VUELOS",
        receivedText: "PASES DE ABORDAR DE LLEGADA HACIA EL AEROPUERTO MÁS CERCANO AL RESORT",
      },
      {
        documentTypeId: boardingPassType.id,
        label: "TICKET DE EQUIPAJE",
        receivedText: "PASES DE ABORDAR DE LLEGADA HACIA EL AEROPUERTO MÁS CERCANO AL RESORT",
      },
      {
        documentTypeId: boardingPassType.id,
        label: "PASES DE ABORDAR DE CONEXIÓN",
        receivedText: "PASES DE ABORDAR DE LLEGADA HACIA EL AEROPUERTO MÁS CERCANO AL RESORT",
      },
      {
        documentTypeId: boardingPassType.id,
        label: "CHECK IN DE VUELO",
        receivedText: "PASES DE ABORDAR DE LLEGADA HACIA EL AEROPUERTO MÁS CERCANO AL RESORT",
      },
      {
        documentTypeId: boardingPassType.id,
        label: "PASES DE ABORDAR DE REGRESO",
        receivedText: "PASES DE ABORDAR DE LLEGADA HACIA EL AEROPUERTO MÁS CERCANO AL RESORT",
      },
      
      // Booking Confirmation options
      {
        documentTypeId: bookingConfType.id,
        label: "RESERVACIÓN EMITIDA POR EL HOTEL",
        receivedText: "CONFIRMACIÓN DE RESERVACIÓN EMITIDA POR EL CLUB VACACIONAL",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "ITINERARIO DE ACTIVIDADES DEL HOTEL",
        receivedText: "CONFIRMACIÓN DE RESERVACIÓN EMITIDA POR EL CLUB VACACIONAL",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "NOTA DE CARGOS DEL HOTEL",
        receivedText: "CONFIRMACIÓN DE RESERVACIÓN EMITIDA POR EL CLUB VACACIONAL",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "PRE CONFIRMACIÓN DE RESERVA",
        receivedText: "RESERVACIÓN CONFIRMADA POR EL CLUB VACACIONAL",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "SOLICITUD DE RESERVA",
        receivedText: "RESERVACIÓN CONFIRMADA POR EL CLUB VACACIONAL",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "FORMATO CORRECTO PERO INCOMPLETO, FALTA NUMERO DE PAX",
        receivedText: "CONFIRMACIÓN DE RESERVA CON LA INFORMACIÓN COMPLETA",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "FORMATO CORRECTO PERO INCOMPLETO, NO MENCIONA NOMBRE DEL HOTEL",
        receivedText: "CONFIRMACIÓN DE RESERVA CON LA INFORMACIÓN COMPLETA",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "FORMATO CORRECTO PERO INCOMPLETO, NO MENCIONA FECHAS DE CHECK IN Y CHECK OUT",
        receivedText: "CONFIRMACIÓN DE RESERVA CON LA INFORMACIÓN COMPLETA",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "BOOKING CONFIRMATION CON TARIFA EN CEROS",
        receivedText: "CONFIRMACIÓN DE RESERVA CON TARIFA PARA COMPROBAR EL USO DE INVENTARIO DE NOCHES",
      },
      {
        documentTypeId: bookingConfType.id,
        label: "ÚNICAMENTE SE RECIBE EL NÚMERO DE CONFIRMACIÓN DE RESERVA",
        receivedText: "DOCUMENTO DE CONFIRMACIÓN DE RESERVACIÓN EMITIDA POR EL CLUB VACACIONAL",
      },
      
      // Payment Method options
      {
        documentTypeId: paymentMethodType.id,
        label: "SOCIOS ENVIAN INFORMACIÓN BANCARIA INCOMPLETA, ÚNICAMENTE SE RECIBE:_____",
        receivedText: "NOMBRE Y DOMICILIO DEL TITULAR DE LA CUENTA, O SI ES MANCOMUNADA, NOMBRE Y DOMICILIO DEL BANCO, ETC...",
      },
      {
        documentTypeId: paymentMethodType.id,
        label: "SOLICITAN QUE EL REEMBOLSO SEA EMITIDO A NOMBRE DE UN TERCERO (ESPECIFICAR NOMBRE)",
        receivedText: "CARTA DE AUTORIZACIÓN PARA EL ENVÍO DEL REEMBOLSO A NOMBRE DE UN TERCERO",
      },
      {
        documentTypeId: paymentMethodType.id,
        label: "NO ESPECIFICAN QUIEN ES EL TITULAR DE LA CUENTA",
        receivedText: "INFORMACIÓN BANCARIA A NOMBRE DE CADA OWNER DEL CERTIFICADO",
      },
      {
        documentTypeId: paymentMethodType.id,
        label: "NO VÁLIDO, SOLICITAN EL REEMBOLSO A UNA TARJETA DE CRÉDITO",
        receivedText: "INFORMACIÓN BANCARIA A NOMBRE DE CADA OWNER DEL CERTIFICADO",
      },
      {
        documentTypeId: paymentMethodType.id,
        label: "NO VÁLIDO, SOLICITAN EL REEMBOLSO A IBERCREDITOS",
        receivedText: "INFORMACIÓN BANCARIA A NOMBRE DE CADA OWNER DEL CERTIFICADO",
      },
    ];

    for (const option of wrongOptions) {
      await db.insert(schema.wrongDocumentOptions).values(option);
    }
    
    console.log("Wrong document options seeded.");
  } else {
    console.log("Wrong document options already exist.");
  }

  // 4. Create admin credential if it doesn't exist
  const existingAdmin = await db.select().from(schema.adminCredentials).limit(1);
  
  if (existingAdmin.length === 0) {
    console.log("Creating admin credential...");
    const defaultPassword = "admin123"; // Change this in production!
    const passwordHash = await bcrypt.hash(defaultPassword, 10);
    
    await db.insert(schema.adminCredentials).values({ passwordHash });
    
    console.log("Admin credential created with password: admin123");
    console.log("IMPORTANT: Change this password in production!");
  } else {
    console.log("Admin credential already exists.");
  }

  console.log("Seed completed successfully!");
  process.exit(0);
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
