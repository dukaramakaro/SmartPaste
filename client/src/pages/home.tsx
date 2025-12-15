import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Copy, Check, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { DocumentType, WrongDocumentOption } from "@shared/schema";

type DocumentStatus = {
  boardingPass: "none" | "missing" | "wrong";
  bookingConfirmation: "none" | "missing" | "wrong";
  paymentMethod: "none" | "missing" | "wrong";
};

type WrongDocumentOptions = {
  boardingPass: string;
  bookingConfirmation: string;
  paymentMethod: string;
};

type ClientData = {
  rawInput: string;
  contractNumber: string;
  clientName: string;
  travelDate: string;
  documentStatus: DocumentStatus;
  wrongDocuments: WrongDocumentOptions;
  paymentMethodCustomReceived: string;
  paymentMethodCustomRequest: string;
};

type DocumentOptionsData = {
  documentType: DocumentType;
  options: WrongDocumentOption[];
};

const initialClientData: ClientData = {
  rawInput: "",
  contractNumber: "",
  clientName: "",
  travelDate: "",
  documentStatus: {
    boardingPass: "none",
    bookingConfirmation: "none",
    paymentMethod: "none",
  },
  wrongDocuments: {
    boardingPass: "",
    bookingConfirmation: "",
    paymentMethod: "",
  },
  paymentMethodCustomReceived: "",
  paymentMethodCustomRequest: "",
};

export default function Home() {
  const [client1, setClient1] = useState<ClientData>(initialClientData);
  const [client2, setClient2] = useState<ClientData>(initialClientData);
  const [copiedClient1, setCopiedClient1] = useState(false);
  const [copiedClient2, setCopiedClient2] = useState(false);
  
  const { toast } = useToast();

  // Fetch document options from API
  const { data: documentOptionsData = [] } = useQuery<DocumentOptionsData[]>({
    queryKey: ["/api/document-options"],
  });

  // Build lookup objects for options and solicitar text
  const wrongOptions: Record<string, Array<{ value: string; label: string; receivedText: string }>> = {};
  const solicitarText: Record<string, string> = {};

  documentOptionsData.forEach(({ documentType, options }) => {
    wrongOptions[documentType.slug] = options.map((opt) => ({
      value: opt.label,  // Use label as the unique identifier
      label: opt.label,
      receivedText: opt.receivedText,
    }));
    solicitarText[documentType.slug] = documentType.solicitar;
  });

  const parseInput = (input: string, clientNum: 1 | 2) => {
    const trimmed = input.trim();
    const match = trimmed.match(/^(\d+)(.+)$/);
    
    const setClient = clientNum === 1 ? setClient1 : setClient2;
    
    if (match) {
      // Found contract number and name
      setClient(prev => ({
        ...prev,
        rawInput: input,
        contractNumber: match[1],
        clientName: match[2].trim()
      }));
    } else if (trimmed.length > 0) {
      // Only name, no contract number
      setClient(prev => ({
        ...prev,
        rawInput: input,
        contractNumber: "",
        clientName: trimmed
      }));
    } else {
      // Empty input
      setClient(prev => ({
        ...prev,
        rawInput: input,
        contractNumber: "",
        clientName: ""
      }));
    }
  };

  const handleCheckboxChange = (
    field: keyof DocumentStatus,
    value: "missing" | "wrong",
    clientNum: 1 | 2
  ) => {
    const setClient = clientNum === 1 ? setClient1 : setClient2;
    const client = clientNum === 1 ? client1 : client2;
    const currentStatus = client.documentStatus[field];
    
    setClient((prev) => ({
      ...prev,
      documentStatus: {
        ...prev.documentStatus,
        [field]: prev.documentStatus[field] === value ? "none" : value,
      },
      // Reset wrong document selection if unchecking "wrong" or switching to "missing"
      wrongDocuments: (currentStatus === value || value === "missing") ? {
        ...prev.wrongDocuments,
        [field]: "",
      } : prev.wrongDocuments,
    }));
  };

  const generateNote = (clientData: ClientData): string => {
    if (!clientData.clientName) {
      return "";
    }

    const issues: string[] = [];
    
    // Helper function to get receivedText for a selected option
    const getReceivedText = (documentType: string, selectedLabel: string): string => {
      const option = wrongOptions[documentType]?.find(opt => opt.value === selectedLabel);
      return option?.receivedText || "";
    };

    // Boarding Pass
    if (clientData.documentStatus.boardingPass === "missing") {
      issues.push(`MISSING BOARDING PASS **SOLICITAR** ${solicitarText.boardingPass || ""}`);
    } else if (clientData.documentStatus.boardingPass === "wrong" && clientData.wrongDocuments.boardingPass) {
      const receivedText = getReceivedText("boardingPass", clientData.wrongDocuments.boardingPass);
      issues.push(
        `WRONG BOARDING PASS **SE RECIBE** ${clientData.wrongDocuments.boardingPass} **SOLICITAR** ${receivedText}`
      );
    }

    // Booking Confirmation
    if (clientData.documentStatus.bookingConfirmation === "missing") {
      issues.push(`MISSING BOOKING CONFIRMATION **SOLICITAR** ${solicitarText.bookingConfirmation || ""}`);
    } else if (clientData.documentStatus.bookingConfirmation === "wrong" && clientData.wrongDocuments.bookingConfirmation) {
      const receivedText = getReceivedText("bookingConfirmation", clientData.wrongDocuments.bookingConfirmation);
      issues.push(
        `WRONG BOOKING CONFIRMATION **SE RECIBE** ${clientData.wrongDocuments.bookingConfirmation} **SOLICITAR** ${receivedText}`
      );
    }

    // Payment Method
    if (clientData.documentStatus.paymentMethod === "missing") {
      issues.push(`MISSING PAYMENT METHOD **SOLICITAR** ${solicitarText.paymentMethod || ""}`);
    } else if (clientData.documentStatus.paymentMethod === "wrong" && clientData.wrongDocuments.paymentMethod) {
      // Si es la opción editable y hay valores personalizados
      if (clientData.wrongDocuments.paymentMethod.includes("SOCIOS ENVIAN INFORMACIÓN BANCARIA INCOMPLETA") && 
          (clientData.paymentMethodCustomReceived || clientData.paymentMethodCustomRequest)) {
        const receivedPart = clientData.paymentMethodCustomReceived ? `**SE RECIBE** ${clientData.paymentMethodCustomReceived}` : "";
        const requestPart = clientData.paymentMethodCustomRequest ? `**SOLICITAR** ${clientData.paymentMethodCustomRequest}` : "";
        const parts = [receivedPart, requestPart].filter(p => p).join(" ");
        issues.push(`WRONG PAYMENT METHOD ${parts}`);
      } else {
        // Opción normal
        const receivedText = getReceivedText("paymentMethod", clientData.wrongDocuments.paymentMethod);
        issues.push(
          `WRONG PAYMENT METHOD **SE RECIBE** ${clientData.wrongDocuments.paymentMethod} **SOLICITAR** ${receivedText}`
        );
      }
    }

    // Build final note
    if (issues.length === 0) {
      if (clientData.contractNumber) {
        return `ID: ${clientData.contractNumber} ${clientData.clientName.toUpperCase()}: Todos los documentos están correctos.`;
      } else {
        return `${clientData.clientName.toUpperCase()}: Todos los documentos están correctos.`;
      }
    }

    // Start note with ID if contract number exists, otherwise just name
    let note = clientData.contractNumber 
      ? `ID: ${clientData.contractNumber} ${clientData.clientName.toUpperCase()}: ${issues.join(", ")}`
      : `${clientData.clientName.toUpperCase()}: ${issues.join(", ")}`;

    if (clientData.travelDate) {
      // Parse various date formats
      let travel: Date | null = null;
      
      // Check if it's already in YYYY-MM-DD format
      if (/^\d{4}[-\/]\d{2}[-\/]\d{2}$/.test(clientData.travelDate)) {
        const parts = clientData.travelDate.split(/[\/\-]/);
        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]) - 1; // Month is 0-indexed
        const day = parseInt(parts[2]);
        travel = new Date(year, month, day);
      } else {
        // Try to parse DD/MM/YYYY or MM/DD/YYYY format
        const parts = clientData.travelDate.split(/[\/\-\.]/);
        if (parts.length === 3) {
          const first = parseInt(parts[0]);
          const second = parseInt(parts[1]);
          const year = parseInt(parts[2]);
          
          // If first number is > 12, it must be DD/MM/YYYY
          if (first > 12) {
            travel = new Date(year, second - 1, first); // month is 0-indexed
          } 
          // If second number is > 12, it must be MM/DD/YYYY  
          else if (second > 12) {
            travel = new Date(year, first - 1, second); // month is 0-indexed
          }
          // Ambiguous - assume DD/MM/YYYY (European format)
          else {
            travel = new Date(year, second - 1, first); // month is 0-indexed
          }
        }
      }
      
      // Calculate days from travel date to today
      if (travel && !isNaN(travel.getTime())) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        travel.setHours(0, 0, 0, 0);
        const diffTime = today.getTime() - travel.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        // Only show if diffDays > 0 to avoid negative values
        if (diffDays > 0) {
          note += ` - A ${diffDays} DIAS DE FECHA DE VIAJE`;
        }
      }
    }

    return note;
  };
  
  const copyToClipboard = async (clientNum: 1 | 2) => {
    const clientData = clientNum === 1 ? client1 : client2;
    const note = generateNote(clientData);
    
    if (!note) {
      toast({
        title: "Error",
        description: "Por favor ingrese el nombre del cliente",
        variant: "destructive",
      });
      return;
    }
    
    try {
      await navigator.clipboard.writeText(note);
      if (clientNum === 1) {
        setCopiedClient1(true);
        setTimeout(() => setCopiedClient1(false), 2000);
      } else {
        setCopiedClient2(true);
        setTimeout(() => setCopiedClient2(false), 2000);
      }
      toast({
        title: "Copiado",
        description: `La nota del Cliente ${clientNum} ha sido copiada al portapapeles`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar al portapapeles",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-medium text-foreground">
              Generador de Notas Internas
            </h1>
            <Link href="/admin">
              <Button variant="ghost" size="sm" data-testid="link-admin">
                <Settings className="h-4 w-4 mr-2" />
                Admin
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-[1fr_auto] gap-6">
          {/* Form Section - Both Clients */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Cliente 1 */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground border-b border-border pb-2">
                Cliente 1
              </h2>
              <div className="space-y-6">
                {/* Input Parsing Section */}
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="raw-input-1" className="text-sm font-medium uppercase tracking-wide">
                        Certificado y Nombre
                      </Label>
                      <Input
                        id="raw-input-1"
                        data-testid="input-contract-name-1"
                        placeholder="Pegue aquí: 122941JOSEPH DELANO WETTLESON"
                        value={client1.rawInput}
                        onChange={(e) => parseInput(e.target.value, 1)}
                        className="text-base"
                      />
                      <p className="text-sm text-muted-foreground">
                        Pegue el número de certificado y nombre juntos
                      </p>
                    </div>

                    {client1.clientName && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {client1.contractNumber && (
                          <div className="space-y-2">
                            <Label className="text-sm font-medium uppercase tracking-wide">
                              Número de Certificado
                            </Label>
                            <div className="rounded-md border border-border bg-muted/50 px-3 py-2 text-base" data-testid="text-contract-number-1">
                              {client1.contractNumber}
                            </div>
                          </div>
                        )}
                        <div className={`space-y-2 ${!client1.contractNumber ? 'md:col-span-2' : ''}`}>
                          <Label className="text-sm font-medium uppercase tracking-wide">
                            Nombre del Cliente
                          </Label>
                          <div className="rounded-md border border-border bg-muted/50 px-3 py-2 text-base" data-testid="text-client-name-1">
                            {client1.clientName}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Date Picker */}
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-2">
                      <Label htmlFor="travel-date-1" className="text-sm font-medium uppercase tracking-wide">
                        Fecha de Viaje
                      </Label>
                      <Input
                        id="travel-date-1"
                        data-testid="input-travel-date-1"
                        type="text"
                        placeholder="06/10/2025 o 2025-06-10"
                        value={client1.travelDate}
                        onChange={(e) => setClient1(prev => ({ ...prev, travelDate: e.target.value }))}
                        className="w-full md:w-64 text-base"
                      />
                      <p className="text-sm text-muted-foreground">
                        Pegue o escriba la fecha en cualquier formato
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Document Status Selection */}
                <div className="space-y-4">
                  {/* Boarding Pass */}
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        <Label className="text-base font-medium">
                          Boarding Pass (Pases de Abordaje)
                        </Label>
                        <div className="flex gap-6">
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bp-missing-1"
                              data-testid="checkbox-boarding-missing-1"
                              checked={client1.documentStatus.boardingPass === "missing"}
                              onCheckedChange={() =>
                                handleCheckboxChange("boardingPass", "missing", 1)
                              }
                            />
                            <label
                              htmlFor="bp-missing-1"
                              className="text-base font-normal cursor-pointer"
                            >
                              Missing
                            </label>
                          </div>
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bp-wrong-1"
                              data-testid="checkbox-boarding-wrong-1"
                              checked={client1.documentStatus.boardingPass === "wrong"}
                              onCheckedChange={() =>
                                handleCheckboxChange("boardingPass", "wrong", 1)
                              }
                            />
                            <label
                              htmlFor="bp-wrong-1"
                              className="text-base font-normal cursor-pointer"
                            >
                              Wrong
                            </label>
                          </div>
                        </div>
                        
                        {client1.documentStatus.boardingPass === "wrong" && (
                          <div className="space-y-2 mt-4">
                            <Label htmlFor="bp-received-1" className="text-sm font-medium uppercase tracking-wide">
                              ¿Qué recibió?
                            </Label>
                            <Select
                              value={client1.wrongDocuments.boardingPass}
                              onValueChange={(value) =>
                                setClient1((prev) => ({ ...prev, wrongDocuments: { ...prev.wrongDocuments, boardingPass: value } }))
                              }
                            >
                              <SelectTrigger id="bp-received-1" data-testid="select-boarding-received-1">
                                <SelectValue placeholder="Seleccione el documento recibido" />
                              </SelectTrigger>
                              <SelectContent>
                                {(wrongOptions.boardingPass || []).map((option: { value: string; label: string }) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Booking Confirmation */}
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        <Label className="text-base font-medium">
                          Booking Confirmation (Confirmación de Reservación)
                        </Label>
                        <div className="flex gap-6">
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bc-missing-1"
                              data-testid="checkbox-booking-missing-1"
                              checked={client1.documentStatus.bookingConfirmation === "missing"}
                              onCheckedChange={() =>
                                handleCheckboxChange("bookingConfirmation", "missing", 1)
                              }
                            />
                            <label
                              htmlFor="bc-missing-1"
                              className="text-base font-normal cursor-pointer"
                            >
                              Missing
                            </label>
                          </div>
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bc-wrong-1"
                              data-testid="checkbox-booking-wrong-1"
                              checked={client1.documentStatus.bookingConfirmation === "wrong"}
                              onCheckedChange={() =>
                                handleCheckboxChange("bookingConfirmation", "wrong", 1)
                              }
                            />
                            <label
                              htmlFor="bc-wrong-1"
                              className="text-base font-normal cursor-pointer"
                            >
                              Wrong
                            </label>
                          </div>
                        </div>
                        
                        {client1.documentStatus.bookingConfirmation === "wrong" && (
                          <div className="space-y-2 mt-4">
                            <Label htmlFor="bc-received-1" className="text-sm font-medium uppercase tracking-wide">
                              ¿Qué recibió?
                            </Label>
                            <Select
                              value={client1.wrongDocuments.bookingConfirmation}
                              onValueChange={(value) =>
                                setClient1((prev) => ({ ...prev, wrongDocuments: { ...prev.wrongDocuments, bookingConfirmation: value } }))
                              }
                            >
                              <SelectTrigger id="bc-received-1" data-testid="select-booking-received-1">
                                <SelectValue placeholder="Seleccione el documento recibido" />
                              </SelectTrigger>
                              <SelectContent>
                                {(wrongOptions.bookingConfirmation || []).map((option: { value: string; label: string }) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Payment Method */}
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        <Label className="text-base font-medium">
                          Payment Method (Método de Pago)
                        </Label>
                        <div className="flex gap-6">
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="pm-missing-1"
                              data-testid="checkbox-payment-missing-1"
                              checked={client1.documentStatus.paymentMethod === "missing"}
                              onCheckedChange={() =>
                                handleCheckboxChange("paymentMethod", "missing", 1)
                              }
                            />
                            <label
                              htmlFor="pm-missing-1"
                              className="text-base font-normal cursor-pointer"
                            >
                              Missing
                            </label>
                          </div>
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="pm-wrong-1"
                              data-testid="checkbox-payment-wrong-1"
                              checked={client1.documentStatus.paymentMethod === "wrong"}
                              onCheckedChange={() =>
                                handleCheckboxChange("paymentMethod", "wrong", 1)
                              }
                            />
                            <label
                              htmlFor="pm-wrong-1"
                              className="text-base font-normal cursor-pointer"
                            >
                              Wrong
                            </label>
                          </div>
                        </div>
                        
                        {client1.documentStatus.paymentMethod === "wrong" && (
                          <div className="space-y-4 mt-4">
                            <div className="space-y-2">
                              <Label htmlFor="pm-received-1" className="text-sm font-medium uppercase tracking-wide">
                                ¿Qué recibió?
                              </Label>
                              <Select
                                value={client1.wrongDocuments.paymentMethod}
                                onValueChange={(value) => {
                                  setClient1((prev) => ({ ...prev, wrongDocuments: { ...prev.wrongDocuments, paymentMethod: value } }));
                                  // Reset custom fields if switching away from the editable option
                                  if (!value.includes("SOCIOS ENVIAN INFORMACIÓN BANCARIA INCOMPLETA")) {
                                    setClient1((prev) => ({ ...prev, paymentMethodCustomReceived: "", paymentMethodCustomRequest: "" }));
                                  }
                                }}
                              >
                                <SelectTrigger id="pm-received-1" data-testid="select-payment-received-1">
                                  <SelectValue placeholder="Seleccione el documento recibido" />
                                </SelectTrigger>
                                <SelectContent>
                                  {(wrongOptions.paymentMethod || []).map((option: { value: string; label: string }) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            {/* Campos editables para la opción especial */}
                            {client1.wrongDocuments.paymentMethod.includes("SOCIOS ENVIAN INFORMACIÓN BANCARIA INCOMPLETA") && (
                              <div className="space-y-4 p-4 rounded-md border border-border bg-muted/30">
                                <div className="space-y-2">
                                  <Label htmlFor="pm-custom-received-1" className="text-sm font-medium uppercase tracking-wide">
                                    Escriba qué recibió
                                  </Label>
                                  <Input
                                    id="pm-custom-received-1"
                                    data-testid="input-payment-custom-received-1"
                                    placeholder="Ej: ÚNICAMENTE NOMBRE DEL TITULAR"
                                    value={client1.paymentMethodCustomReceived}
                                    onChange={(e) => setClient1((prev) => ({ ...prev, paymentMethodCustomReceived: e.target.value }))}
                                    className="text-base"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="pm-custom-request-1" className="text-sm font-medium uppercase tracking-wide">
                                    Escriba qué debe solicitar
                                  </Label>
                                  <Input
                                    id="pm-custom-request-1"
                                    data-testid="input-payment-custom-request-1"
                                    placeholder="Ej: DOMICILIO DEL TITULAR Y NÚMERO DE CUENTA"
                                    value={client1.paymentMethodCustomRequest}
                                    onChange={(e) => setClient1((prev) => ({ ...prev, paymentMethodCustomRequest: e.target.value }))}
                                    className="text-base"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
            
            {/* Cliente 2 */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground border-b border-border pb-2">
                Cliente 2
              </h2>
              <div className="space-y-6">
                {/* Input Parsing Section */}
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="raw-input-2" className="text-sm font-medium uppercase tracking-wide">
                        Certificado y Nombre
                      </Label>
                      <Input
                        id="raw-input-2"
                        data-testid="input-contract-name-2"
                        placeholder="Pegue aquí: 122941JOSEPH DELANO WETTLESON"
                        value={client2.rawInput}
                        onChange={(e) => parseInput(e.target.value, 2)}
                        className="text-base"
                      />
                      <p className="text-sm text-muted-foreground">
                        Pegue el número de certificado y nombre juntos
                      </p>
                    </div>

                    {client2.clientName && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {client2.contractNumber && (
                          <div className="space-y-2">
                            <Label className="text-sm font-medium uppercase tracking-wide">
                              Número de Certificado
                            </Label>
                            <div className="rounded-md border border-border bg-muted/50 px-3 py-2 text-base" data-testid="text-contract-number-2">
                              {client2.contractNumber}
                            </div>
                          </div>
                        )}
                        <div className={`space-y-2 ${!client2.contractNumber ? 'md:col-span-2' : ''}`}>
                          <Label className="text-sm font-medium uppercase tracking-wide">
                            Nombre del Cliente
                          </Label>
                          <div className="rounded-md border border-border bg-muted/50 px-3 py-2 text-base" data-testid="text-client-name-2">
                            {client2.clientName}
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Date Picker */}
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-2">
                      <Label htmlFor="travel-date-2" className="text-sm font-medium uppercase tracking-wide">
                        Fecha de Viaje
                      </Label>
                      <Input
                        id="travel-date-2"
                        data-testid="input-travel-date-2"
                        type="text"
                        placeholder="06/10/2025 o 2025-06-10"
                        value={client2.travelDate}
                        onChange={(e) => setClient2(prev => ({ ...prev, travelDate: e.target.value }))}
                        className="w-full md:w-64 text-base"
                      />
                      <p className="text-sm text-muted-foreground">
                        Pegue o escriba la fecha en cualquier formato
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Document Status Selection */}
                <div className="space-y-4">
                  {/* Boarding Pass */}
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        <Label className="text-base font-medium">
                          Boarding Pass (Pases de Abordaje)
                        </Label>
                        <div className="flex gap-6">
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bp-missing-2"
                              data-testid="checkbox-boarding-missing-2"
                              checked={client2.documentStatus.boardingPass === "missing"}
                              onCheckedChange={() =>
                                handleCheckboxChange("boardingPass", "missing", 2)
                              }
                            />
                            <label
                              htmlFor="bp-missing-2"
                              className="text-base font-normal cursor-pointer"
                            >
                              Missing
                            </label>
                          </div>
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bp-wrong-2"
                              data-testid="checkbox-boarding-wrong-2"
                              checked={client2.documentStatus.boardingPass === "wrong"}
                              onCheckedChange={() =>
                                handleCheckboxChange("boardingPass", "wrong", 2)
                              }
                            />
                            <label
                              htmlFor="bp-wrong-2"
                              className="text-base font-normal cursor-pointer"
                            >
                              Wrong
                            </label>
                          </div>
                        </div>
                        
                        {client2.documentStatus.boardingPass === "wrong" && (
                          <div className="space-y-2 mt-4">
                            <Label htmlFor="bp-received-2" className="text-sm font-medium uppercase tracking-wide">
                              ¿Qué recibió?
                            </Label>
                            <Select
                              value={client2.wrongDocuments.boardingPass}
                              onValueChange={(value) =>
                                setClient2((prev) => ({ ...prev, wrongDocuments: { ...prev.wrongDocuments, boardingPass: value } }))
                              }
                            >
                              <SelectTrigger id="bp-received-2" data-testid="select-boarding-received-2">
                                <SelectValue placeholder="Seleccione el documento recibido" />
                              </SelectTrigger>
                              <SelectContent>
                                {(wrongOptions.boardingPass || []).map((option: { value: string; label: string }) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Booking Confirmation */}
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        <Label className="text-base font-medium">
                          Booking Confirmation (Confirmación de Reservación)
                        </Label>
                        <div className="flex gap-6">
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bc-missing-2"
                              data-testid="checkbox-booking-missing-2"
                              checked={client2.documentStatus.bookingConfirmation === "missing"}
                              onCheckedChange={() =>
                                handleCheckboxChange("bookingConfirmation", "missing", 2)
                              }
                            />
                            <label
                              htmlFor="bc-missing-2"
                              className="text-base font-normal cursor-pointer"
                            >
                              Missing
                            </label>
                          </div>
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="bc-wrong-2"
                              data-testid="checkbox-booking-wrong-2"
                              checked={client2.documentStatus.bookingConfirmation === "wrong"}
                              onCheckedChange={() =>
                                handleCheckboxChange("bookingConfirmation", "wrong", 2)
                              }
                            />
                            <label
                              htmlFor="bc-wrong-2"
                              className="text-base font-normal cursor-pointer"
                            >
                              Wrong
                            </label>
                          </div>
                        </div>
                        
                        {client2.documentStatus.bookingConfirmation === "wrong" && (
                          <div className="space-y-2 mt-4">
                            <Label htmlFor="bc-received-2" className="text-sm font-medium uppercase tracking-wide">
                              ¿Qué recibió?
                            </Label>
                            <Select
                              value={client2.wrongDocuments.bookingConfirmation}
                              onValueChange={(value) =>
                                setClient2((prev) => ({ ...prev, wrongDocuments: { ...prev.wrongDocuments, bookingConfirmation: value } }))
                              }
                            >
                              <SelectTrigger id="bc-received-2" data-testid="select-booking-received-2">
                                <SelectValue placeholder="Seleccione el documento recibido" />
                              </SelectTrigger>
                              <SelectContent>
                                {(wrongOptions.bookingConfirmation || []).map((option: { value: string; label: string }) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Payment Method */}
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-4">
                        <Label className="text-base font-medium">
                          Payment Method (Método de Pago)
                        </Label>
                        <div className="flex gap-6">
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="pm-missing-2"
                              data-testid="checkbox-payment-missing-2"
                              checked={client2.documentStatus.paymentMethod === "missing"}
                              onCheckedChange={() =>
                                handleCheckboxChange("paymentMethod", "missing", 2)
                              }
                            />
                            <label
                              htmlFor="pm-missing-2"
                              className="text-base font-normal cursor-pointer"
                            >
                              Missing
                            </label>
                          </div>
                          <div className="flex items-center space-x-2 min-h-11">
                            <Checkbox
                              id="pm-wrong-2"
                              data-testid="checkbox-payment-wrong-2"
                              checked={client2.documentStatus.paymentMethod === "wrong"}
                              onCheckedChange={() =>
                                handleCheckboxChange("paymentMethod", "wrong", 2)
                              }
                            />
                            <label
                              htmlFor="pm-wrong-2"
                              className="text-base font-normal cursor-pointer"
                            >
                              Wrong
                            </label>
                          </div>
                        </div>
                        
                        {client2.documentStatus.paymentMethod === "wrong" && (
                          <div className="space-y-4 mt-4">
                            <div className="space-y-2">
                              <Label htmlFor="pm-received-2" className="text-sm font-medium uppercase tracking-wide">
                                ¿Qué recibió?
                              </Label>
                              <Select
                                value={client2.wrongDocuments.paymentMethod}
                                onValueChange={(value) => {
                                  setClient2((prev) => ({ ...prev, wrongDocuments: { ...prev.wrongDocuments, paymentMethod: value } }));
                                  // Reset custom fields if switching away from the editable option
                                  if (!value.includes("SOCIOS ENVIAN INFORMACIÓN BANCARIA INCOMPLETA")) {
                                    setClient2((prev) => ({ ...prev, paymentMethodCustomReceived: "", paymentMethodCustomRequest: "" }));
                                  }
                                }}
                              >
                                <SelectTrigger id="pm-received-2" data-testid="select-payment-received-2">
                                  <SelectValue placeholder="Seleccione el documento recibido" />
                                </SelectTrigger>
                                <SelectContent>
                                  {(wrongOptions.paymentMethod || []).map((option: { value: string; label: string }) => (
                                    <SelectItem key={option.value} value={option.value}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            {/* Campos editables para la opción especial */}
                            {client2.wrongDocuments.paymentMethod.includes("SOCIOS ENVIAN INFORMACIÓN BANCARIA INCOMPLETA") && (
                              <div className="space-y-4 p-4 rounded-md border border-border bg-muted/30">
                                <div className="space-y-2">
                                  <Label htmlFor="pm-custom-received-2" className="text-sm font-medium uppercase tracking-wide">
                                    Escriba qué recibió
                                  </Label>
                                  <Input
                                    id="pm-custom-received-2"
                                    data-testid="input-payment-custom-received-2"
                                    placeholder="Ej: ÚNICAMENTE NOMBRE DEL TITULAR"
                                    value={client2.paymentMethodCustomReceived}
                                    onChange={(e) => setClient2((prev) => ({ ...prev, paymentMethodCustomReceived: e.target.value }))}
                                    className="text-base"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="pm-custom-request-2" className="text-sm font-medium uppercase tracking-wide">
                                    Escriba qué debe solicitar
                                  </Label>
                                  <Input
                                    id="pm-custom-request-2"
                                    data-testid="input-payment-custom-request-2"
                                    placeholder="Ej: DOMICILIO DEL TITULAR Y NÚMERO DE CUENTA"
                                    value={client2.paymentMethodCustomRequest}
                                    onChange={(e) => setClient2((prev) => ({ ...prev, paymentMethodCustomRequest: e.target.value }))}
                                    className="text-base"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>

          {/* Preview Section - Two Separate Clipboards */}
          <div className="lg:sticky lg:top-8 lg:self-start space-y-6">
            {/* Cliente 1 Preview */}
            <Card className="lg:w-96">
              <CardContent className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium uppercase tracking-wide">
                    Nota Cliente 1
                  </Label>
                  <div
                    className="rounded-md border border-border bg-muted/30 p-4 min-h-24 text-base whitespace-pre-wrap"
                    data-testid="text-generated-note-1"
                  >
                    {generateNote(client1) || "Ingrese los datos del Cliente 1"}
                  </div>
                </div>

                <Button
                  data-testid="button-copy-1"
                  onClick={() => copyToClipboard(1)}
                  className="w-full"
                  disabled={!client1.clientName}
                >
                  {copiedClient1 ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copiar Cliente 1
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Cliente 2 Preview */}
            <Card className="lg:w-96">
              <CardContent className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium uppercase tracking-wide">
                    Nota Cliente 2
                  </Label>
                  <div
                    className="rounded-md border border-border bg-muted/30 p-4 min-h-24 text-base whitespace-pre-wrap"
                    data-testid="text-generated-note-2"
                  >
                    {generateNote(client2) || "Ingrese los datos del Cliente 2"}
                  </div>
                </div>

                <Button
                  data-testid="button-copy-2"
                  onClick={() => copyToClipboard(2)}
                  className="w-full"
                  disabled={!client2.clientName}
                >
                  {copiedClient2 ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copiar Cliente 2
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
