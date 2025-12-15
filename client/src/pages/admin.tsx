import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, Plus, LogOut } from "lucide-react";
import type { WrongDocumentOption, DocumentType } from "@shared/schema";

type OptionWithType = WrongDocumentOption & {
  documentType?: DocumentType;
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { toast } = useToast();

  // Check session on mount
  const { data: sessionData } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/session"],
    enabled: !isAuthenticated,
  });

  // Update authentication state when session data changes
  useEffect(() => {
    if (sessionData?.isAdmin && !isAuthenticated) {
      setIsAuthenticated(true);
    }
  }, [sessionData, isAuthenticated]);

  const loginMutation = useMutation({
    mutationFn: async (pwd: string) => {
      return await apiRequest("POST", "/api/admin/login", { password: pwd });
    },
    onSuccess: () => {
      setIsAuthenticated(true);
      toast({
        title: "Acceso concedido",
        description: "Bienvenido al panel de administración",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Contraseña incorrecta",
        variant: "destructive",
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(password);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Panel de Administración</CardTitle>
            <CardDescription>
              Ingresa la contraseña del supervisor para continuar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  data-testid="input-admin-password"
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={loginMutation.isPending}
                data-testid="button-admin-login"
              >
                {loginMutation.isPending ? "Verificando..." : "Iniciar Sesión"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AdminPanel setIsAuthenticated={setIsAuthenticated} />;
}

interface AdminPanelProps {
  setIsAuthenticated: (value: boolean) => void;
}

function AdminPanel({ setIsAuthenticated }: AdminPanelProps) {
  const { toast } = useToast();
  const [editingOption, setEditingOption] = useState<OptionWithType | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch document types
  const { data: documentTypes = [] } = useQuery<DocumentType[]>({
    queryKey: ["/api/document-types"],
  });

  // Fetch all options
  const { data: options = [], isLoading } = useQuery<OptionWithType[]>({
    queryKey: ["/api/admin/document-options"],
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/logout");
    },
    onSuccess: async () => {
      // Reset authentication state
      setIsAuthenticated(false);
      // Clear cached session data and refetch
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/session"] });
      await queryClient.refetchQueries({ queryKey: ["/api/admin/session"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/admin/document-options/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/document-options"] });
      queryClient.invalidateQueries({ queryKey: ["/api/document-options"] });
      toast({
        title: "Opción eliminada",
        description: "La opción se eliminó correctamente",
      });
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("¿Estás seguro de eliminar esta opción?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleEdit = (option: OptionWithType) => {
    setEditingOption(option);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingOption(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Panel de Administración</h1>
            <p className="text-muted-foreground">
              Gestiona las opciones de documentos incorrectos
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => logoutMutation.mutate()}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Cerrar Sesión
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Opciones de Documentos Wrong</CardTitle>
                <CardDescription>
                  Administra las opciones que aparecen cuando un documento está incorrecto
                </CardDescription>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleAdd} data-testid="button-add-option">
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar Opción
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <OptionForm
                    option={editingOption}
                    documentTypes={documentTypes}
                    onClose={() => {
                      setIsDialogOpen(false);
                      setEditingOption(null);
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center py-8 text-muted-foreground">Cargando...</p>
            ) : options.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No hay opciones configuradas
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo de Documento</TableHead>
                    <TableHead>Etiqueta</TableHead>
                    <TableHead>Texto Recibido</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {options.map((option) => (
                    <TableRow key={option.id}>
                      <TableCell>{option.documentType?.label}</TableCell>
                      <TableCell>{option.label}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {option.receivedText}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(option)}
                            data-testid={`button-edit-${option.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDelete(option.id)}
                            data-testid={`button-delete-${option.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface OptionFormProps {
  option: OptionWithType | null;
  documentTypes: DocumentType[];
  onClose: () => void;
}

function OptionForm({ option, documentTypes, onClose }: OptionFormProps) {
  const [formData, setFormData] = useState({
    documentTypeId: option?.documentTypeId || "",
    label: option?.label || "",
    receivedText: option?.receivedText || "",
  });
  const { toast } = useToast();

  const saveMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (option) {
        return await apiRequest("PATCH", `/api/admin/document-options/${option.id}`, data);
      } else {
        return await apiRequest("POST", "/api/admin/document-options", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/document-options"] });
      queryClient.invalidateQueries({ queryKey: ["/api/document-options"] });
      toast({
        title: option ? "Opción actualizada" : "Opción creada",
        description: option
          ? "La opción se actualizó correctamente"
          : "La opción se creó correctamente",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo guardar la opción",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>
          {option ? "Editar Opción" : "Agregar Nueva Opción"}
        </DialogTitle>
        <DialogDescription>
          Configura los detalles de la opción de documento incorrecto
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div className="space-y-2">
          <Label htmlFor="documentType">Tipo de Documento</Label>
          <Select
            value={formData.documentTypeId}
            onValueChange={(value) =>
              setFormData({ ...formData, documentTypeId: value })
            }
          >
            <SelectTrigger data-testid="select-document-type">
              <SelectValue placeholder="Selecciona un tipo" />
            </SelectTrigger>
            <SelectContent>
              {documentTypes.map((type) => (
                <SelectItem key={type.id} value={type.id}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="label">Etiqueta (para el dropdown)</Label>
          <Input
            id="label"
            value={formData.label}
            onChange={(e) =>
              setFormData({ ...formData, label: e.target.value })
            }
            placeholder="ej: Itinerario"
            data-testid="input-label"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="receivedText">Texto Recibido (SE RECIBE...)</Label>
          <Input
            id="receivedText"
            value={formData.receivedText}
            onChange={(e) =>
              setFormData({ ...formData, receivedText: e.target.value })
            }
            placeholder="ej: SE RECIBE ITINERARIO"
            data-testid="input-received-text"
          />
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          data-testid="button-cancel"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={saveMutation.isPending}
          data-testid="button-save"
        >
          {saveMutation.isPending ? "Guardando..." : "Guardar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
