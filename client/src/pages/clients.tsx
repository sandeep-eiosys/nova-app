import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

// Quill modules configuration
const quillModules = {
  toolbar: [
    ["bold", "italic", "underline"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["clean"],
  ],
};

const quillFormats = ["bold", "italic", "underline", "list", "bullet"];
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirmation-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Building,
  Phone,
  Mail,
  Globe,
  Edit,
  Trash2,
  Users,
  MoreHorizontal,
  Copy,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { Client, Contact } from "@shared/schema";

export default function Clients() {
  const { user } = useAuth();
  const { canCreateResource, canUpdateResource, canDeleteResource } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);

  const [newClient, setNewClient] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    address: "",
    website: "",
    gst: "",
    notes: "",
    status: "Active",
  });

  const [editClient, setEditClient] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    address: "",
    website: "",
    gst: "",
    notes: "",
    status: "Active",
  });

  // Contact management state
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [newContact, setNewContact] = useState({
    name: "",
    email: "",
    phone: "",
    position: "",
    notes: "",
  });
  const [isEditContactDialogOpen, setIsEditContactDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [editContact, setEditContact] = useState({
    name: "",
    email: "",
    phone: "",
    position: "",
    notes: "",
  });

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["/api/clients"],
  }) as { data: any[]; isLoading: boolean };

  const { data: contacts = [] } = useQuery({
    queryKey: ["/api/contacts"],
  }) as { data: any[] };

  const createClientMutation = useMutation({
    mutationFn: async (data: typeof newClient) => {
      return apiRequest("POST", "/api/clients", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Success",
        description: "Client created successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
      setNewClient({
        name: "",
        email: "",
        phone: "",
        company: "",
        address: "",
        website: "",
        gst: "",
        notes: "",
        status: "Active",
      });
      setIsCreateDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create client",
        variant: "destructive",
      });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async (data: { id: number } & typeof editClient) => {
      const response = await apiRequest("PUT", `/api/clients/${data.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Success",
        description: "Client updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
      setEditClient({
        name: "",
        email: "",
        phone: "",
        company: "",
        address: "",
        website: "",
        gst: "",
        notes: "",
        status: "Active",
      });
      setIsEditDialogOpen(false);
      setEditingClient(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update client",
        variant: "destructive",
      });
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({
        title: "Success",
        description: "Client deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete client",
        variant: "destructive",
      });
    },
  });

  const handleCreateClient = () => {
    if (!newClient.name.trim()) {
      toast({
        title: "Error",
        description: "Client name is required",
        variant: "destructive",
      });
      return;
    }
    createClientMutation.mutate(newClient);
  };

  const handleUpdateClient = () => {
    if (!editClient.name.trim()) {
      toast({
        title: "Error",
        description: "Client name is required",
        variant: "destructive",
      });
      return;
    }
    if (!editingClient) return;

    updateClientMutation.mutate({
      id: editingClient.id,
      ...editClient,
    });
  };

  const handleEditClient = (client: Client) => {
    setEditingClient(client);
    setEditClient({
      name: client.name,
      email: client.email || "",
      phone: client.phone || "",
      company: client.company || "",
      address: client.address || "",
      website: client.website || "",
      gst: client.gst || "",
      notes: client.notes || "",
      status: client.status || "Active",
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteClient = (client: Client) => {
    setClientToDelete(client);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteClient = () => {
    if (clientToDelete) {
      deleteClientMutation.mutate(clientToDelete.id);
      setIsDeleteDialogOpen(false);
      setClientToDelete(null);
    }
  };

  const handleManageContacts = (clientId: number) => {
    setSelectedClientId(clientId);
    setIsContactDialogOpen(true);
  };

  const createContactMutation = useMutation({
    mutationFn: async (data: typeof newContact & { clientId: number }) => {
      const response = await apiRequest("POST", "/api/contacts", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Success",
        description: "Contact created successfully",
      });
      setNewContact({
        name: "",
        email: "",
        phone: "",
        position: "",
        notes: "",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create contact",
        variant: "destructive",
      });
    },
  });

  const updateContactMutation = useMutation({
    mutationFn: async (data: { id: number } & typeof editContact) => {
      const response = await apiRequest("PUT", `/api/contacts/${data.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Success",
        description: "Contact updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
      setEditContact({
        name: "",
        email: "",
        phone: "",
        position: "",
        notes: "",
      });
      setIsEditContactDialogOpen(false);
      setEditingContact(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update contact",
        variant: "destructive",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Success",
        description: "Contact deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete contact",
        variant: "destructive",
      });
    },
  });

  const handleCreateContact = () => {
    if (!newContact.name.trim()) {
      toast({
        title: "Error",
        description: "Contact name is required",
        variant: "destructive",
      });
      return;
    }
    if (!selectedClientId) return;

    createContactMutation.mutate({
      ...newContact,
      clientId: selectedClientId,
    });
  };

  const handleEditContact = (contact: Contact) => {
    setEditingContact(contact);
    setEditContact({
      name: contact.name,
      email: contact.email || "",
      phone: contact.phone || "",
      position: contact.position || "",
      notes: contact.notes || "",
    });
    setIsEditContactDialogOpen(true);
  };

  const handleUpdateContact = () => {
    if (!editContact.name.trim()) {
      toast({
        title: "Error",
        description: "Contact name is required",
        variant: "destructive",
      });
      return;
    }
    if (!editingContact) return;

    updateContactMutation.mutate({
      id: editingContact.id,
      ...editContact,
    });
  };

  const handleDeleteContact = (contactId: number) => {
    deleteContactMutation.mutate(contactId);
  };

  const getClientContacts = (clientId: number) => {
    return (contacts as Contact[]).filter(
      (contact: Contact) => contact.clientId === clientId
    );
  };

  const filteredClients = (clients as Client[]).filter((client: Client) => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.company?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || client.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Clients & Contacts</h2>
        {canCreateResource("clients") && (
          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Client
              </Button>
            </DialogTrigger>
            <DialogContent className="dialog-content-standard">
              <DialogHeader>
                <DialogTitle>Create New Client</DialogTitle>
              </DialogHeader>
              <div className="dialog-form-container">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="client-name">Name *</Label>
                    <Input
                      id="client-name"
                      value={newClient.name}
                      onChange={(e) =>
                        setNewClient({ ...newClient, name: e.target.value })
                      }
                      placeholder="Enter client name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-email">Email</Label>
                    <Input
                      id="client-email"
                      type="email"
                      value={newClient.email}
                      onChange={(e) =>
                        setNewClient({ ...newClient, email: e.target.value })
                      }
                      placeholder="Enter email address"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-phone">Phone</Label>
                    <Input
                      id="client-phone"
                      value={newClient.phone}
                      onChange={(e) =>
                        setNewClient({ ...newClient, phone: e.target.value })
                      }
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-company">Company</Label>
                    <Input
                      id="client-company"
                      value={newClient.company}
                      onChange={(e) =>
                        setNewClient({ ...newClient, company: e.target.value })
                      }
                      placeholder="Enter company name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-website">Website</Label>
                    <Input
                      id="client-website"
                      value={newClient.website}
                      onChange={(e) =>
                        setNewClient({ ...newClient, website: e.target.value })
                      }
                      placeholder="Enter website URL"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-gst">GST Number</Label>
                    <Input
                      id="client-gst"
                      value={newClient.gst}
                      onChange={(e) =>
                        setNewClient({ ...newClient, gst: e.target.value })
                      }
                      placeholder="Enter GST number"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-status">Status</Label>
                    <Select
                      value={newClient.status}
                      onValueChange={(value) =>
                        setNewClient({ ...newClient, status: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                        <SelectItem value="Prospect">Prospect</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="client-address">Address</Label>
                  <ReactQuill
                    theme="snow"
                    value={newClient.address}
                    onChange={(value) =>
                      setNewClient({ ...newClient, address: value })
                    }
                    placeholder="Enter client address..."
                    modules={quillModules}
                    formats={quillFormats}
                    style={{ height: "150px", marginBottom: "2rem" }}
                  />
                </div>
                <div>
                  <Label htmlFor="client-notes">Notes</Label>
                  <Textarea
                    id="client-notes"
                    value={newClient.notes}
                    onChange={(e) =>
                      setNewClient({ ...newClient, notes: e.target.value })
                    }
                    placeholder="Enter notes"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateClient}
                    disabled={createClientMutation.isPending}
                  >
                    {createClientMutation.isPending
                      ? "Creating..."
                      : "Create Client"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Contact Management Dialog */}
      <Dialog open={isContactDialogOpen} onOpenChange={setIsContactDialogOpen}>
        <DialogContent className="dialog-content-large">
          <DialogHeader>
            <DialogTitle>
              Manage Contacts -{" "}
              {selectedClientId
                ? clients.find((c: Client) => c.id === selectedClientId)?.name
                : ""}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Add New Contact Form */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 text-gray-900">
                Add New Contact
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="contact-name">Name *</Label>
                  <Input
                    id="contact-name"
                    value={newContact.name}
                    onChange={(e) =>
                      setNewContact({ ...newContact, name: e.target.value })
                    }
                    placeholder="Enter contact name"
                  />
                </div>
                <div>
                  <Label htmlFor="contact-email">Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={newContact.email}
                    onChange={(e) =>
                      setNewContact({ ...newContact, email: e.target.value })
                    }
                    placeholder="Enter email address"
                  />
                </div>
                <div>
                  <Label htmlFor="contact-phone">Phone</Label>
                  <Input
                    id="contact-phone"
                    value={newContact.phone}
                    onChange={(e) =>
                      setNewContact({ ...newContact, phone: e.target.value })
                    }
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="contact-position">Position</Label>
                  <Input
                    id="contact-position"
                    value={newContact.position}
                    onChange={(e) =>
                      setNewContact({ ...newContact, position: e.target.value })
                    }
                    placeholder="Enter position/role"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="contact-notes">Notes</Label>
                  <Textarea
                    id="contact-notes"
                    value={newContact.notes}
                    onChange={(e) =>
                      setNewContact({ ...newContact, notes: e.target.value })
                    }
                    placeholder="Enter notes"
                    rows={2}
                  />
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <Button
                  onClick={handleCreateContact}
                  disabled={createContactMutation.isPending}
                >
                  {createContactMutation.isPending
                    ? "Adding..."
                    : "Add Contact"}
                </Button>
              </div>
            </div>

            {/* Existing Contacts */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Existing Contacts</h3>
              <div className="space-y-3">
                {selectedClientId &&
                  getClientContacts(selectedClientId).map(
                    (contact: Contact) => (
                      <Card key={contact.id} className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-medium">{contact.name}</h4>
                            {contact.position && (
                              <p className="text-sm text-gray-600">
                                {contact.position}
                              </p>
                            )}
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                              {contact.email && (
                                <div className="flex items-center">
                                  <Mail className="h-3 w-3 mr-1" />
                                  {contact.email}
                                </div>
                              )}
                              {contact.phone && (
                                <div className="flex items-center">
                                  <Phone className="h-3 w-3 mr-1" />
                                  {contact.phone}
                                </div>
                              )}
                            </div>
                            {contact.notes && (
                              <p className="text-sm text-gray-600 mt-2">
                                {contact.notes}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditContact(contact)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteContact(contact.id)}
                              className="text-red-600 hover:text-red-800"
                              disabled={deleteContactMutation.isPending}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    )
                  )}
                {selectedClientId &&
                  getClientContacts(selectedClientId).length === 0 && (
                    <p className="text-center text-gray-500 py-8">
                      No contacts found for this client
                    </p>
                  )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            className="pl-10"
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-48">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
              <SelectItem value="Prospect">Prospect</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClients.map((client: Client) => (
          <Card key={client.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg">{client.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant={
                        client.status === "Active" ? "default" : "secondary"
                      }
                    >
                      {client.status}
                    </Badge>
                    {client.company && (
                      <Badge variant="outline">
                        <Building className="h-3 w-3 mr-1" />
                        {client.company}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="space-y-2">
                  {client.email && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Mail className="h-4 w-4 mr-2" />
                      {client.email}
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Phone className="h-4 w-4 mr-2" />
                      {client.phone}
                    </div>
                  )}
                  {client.website && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Globe className="h-4 w-4 mr-2" />
                      {client.website}
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center text-xs text-gray-500 mb-2">
                  <span>Contacts: {getClientContacts(client.id).length}</span>
                  <span>
                    Created: {new Date(client.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex space-x-2">
                  {canUpdateResource("clients") && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleManageContacts(client.id)}
                      className="flex-1"
                    >
                      <Users className="h-3 w-3 mr-1" />
                      Manage Contacts
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <MoreHorizontal className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => handleEditClient(client)}
                      >
                        <Edit className="h-3 w-3 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      {canDeleteResource("clients") && (
                        <DropdownMenuItem
                          onClick={() => handleDeleteClient(client)}
                          disabled={deleteClientMutation.isPending}
                          className="text-red-600"
                        >
                          <Trash2 className="h-3 w-3 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {!canUpdateResource("clients") &&
                    !canDeleteResource("clients") && (
                      <span className="text-gray-400 text-sm">View only</span>
                    )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredClients.length === 0 && (
        <div className="text-center py-12">
          <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No clients found
          </h3>
          <p className="text-gray-600">
            {searchTerm || statusFilter !== "all"
              ? "Try adjusting your search or filters"
              : "Create your first client to get started"}
          </p>
        </div>
      )}

      {/* Edit Client Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="dialog-content-standard">
          <DialogHeader>
            <DialogTitle>Edit Client</DialogTitle>
          </DialogHeader>
          <div className="dialog-form-container">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-client-name">Name *</Label>
                <Input
                  id="edit-client-name"
                  value={editClient.name}
                  onChange={(e) =>
                    setEditClient({ ...editClient, name: e.target.value })
                  }
                  placeholder="Enter client name"
                />
              </div>
              <div>
                <Label htmlFor="edit-client-email">Email</Label>
                <Input
                  id="edit-client-email"
                  type="email"
                  value={editClient.email}
                  onChange={(e) =>
                    setEditClient({ ...editClient, email: e.target.value })
                  }
                  placeholder="Enter email address"
                />
              </div>
              <div>
                <Label htmlFor="edit-client-phone">Phone</Label>
                <Input
                  id="edit-client-phone"
                  value={editClient.phone}
                  onChange={(e) =>
                    setEditClient({ ...editClient, phone: e.target.value })
                  }
                  placeholder="Enter phone number"
                />
              </div>
              <div>
                <Label htmlFor="edit-client-company">Company</Label>
                <Input
                  id="edit-client-company"
                  value={editClient.company}
                  onChange={(e) =>
                    setEditClient({ ...editClient, company: e.target.value })
                  }
                  placeholder="Enter company name"
                />
              </div>
              <div>
                <Label htmlFor="edit-client-website">Website</Label>
                <Input
                  id="edit-client-website"
                  value={editClient.website}
                  onChange={(e) =>
                    setEditClient({ ...editClient, website: e.target.value })
                  }
                  placeholder="Enter website URL"
                />
              </div>
              <div>
                <Label htmlFor="edit-client-gst">GST Number</Label>
                <Input
                  id="edit-client-gst"
                  value={editClient.gst}
                  onChange={(e) =>
                    setEditClient({ ...editClient, gst: e.target.value })
                  }
                  placeholder="Enter GST number"
                />
              </div>
              <div>
                <Label htmlFor="edit-client-status">Status</Label>
                <Select
                  value={editClient.status}
                  onValueChange={(value) =>
                    setEditClient({ ...editClient, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                    <SelectItem value="Prospect">Prospect</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="edit-client-address">Address</Label>
              <ReactQuill
                theme="snow"
                value={editClient.address}
                onChange={(value) =>
                  setEditClient({ ...editClient, address: value })
                }
                placeholder="Enter client address..."
                modules={quillModules}
                formats={quillFormats}
                style={{ height: "150px", marginBottom: "2rem" }}
              />
            </div>
            <div>
              <Label htmlFor="edit-client-notes">Notes</Label>
              <Textarea
                id="edit-client-notes"
                value={editClient.notes}
                onChange={(e) =>
                  setEditClient({ ...editClient, notes: e.target.value })
                }
                placeholder="Enter notes"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdateClient}
                disabled={updateClientMutation.isPending}
              >
                {updateClientMutation.isPending
                  ? "Updating..."
                  : "Update Client"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={confirmDeleteClient}
        title="Delete Client"
        description="This action cannot be undone. This will permanently delete the client and all associated contacts and project assignments."
        itemName={clientToDelete?.name || ""}
        isDeleting={deleteClientMutation.isPending}
      />

      {/* Edit Contact Dialog */}
      <Dialog open={isEditContactDialogOpen} onOpenChange={setIsEditContactDialogOpen}>
        <DialogContent className="dialog-content-standard">
          <DialogHeader>
            <DialogTitle>Edit Contact</DialogTitle>
          </DialogHeader>
          <div className="dialog-form-container">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-contact-name">Name *</Label>
                <Input
                  id="edit-contact-name"
                  value={editContact.name}
                  onChange={(e) =>
                    setEditContact({ ...editContact, name: e.target.value })
                  }
                  placeholder="Enter contact name"
                />
              </div>
              <div>
                <Label htmlFor="edit-contact-position">Position</Label>
                <Input
                  id="edit-contact-position"
                  value={editContact.position}
                  onChange={(e) =>
                    setEditContact({ ...editContact, position: e.target.value })
                  }
                  placeholder="Enter position"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-contact-email">Email</Label>
                <Input
                  id="edit-contact-email"
                  type="email"
                  value={editContact.email}
                  onChange={(e) =>
                    setEditContact({ ...editContact, email: e.target.value })
                  }
                  placeholder="Enter email address"
                />
              </div>
              <div>
                <Label htmlFor="edit-contact-phone">Phone</Label>
                <Input
                  id="edit-contact-phone"
                  value={editContact.phone}
                  onChange={(e) =>
                    setEditContact({ ...editContact, phone: e.target.value })
                  }
                  placeholder="Enter phone number"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-contact-notes">Notes</Label>
              <Textarea
                id="edit-contact-notes"
                value={editContact.notes}
                onChange={(e) =>
                  setEditContact({ ...editContact, notes: e.target.value })
                }
                placeholder="Enter any notes about this contact"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsEditContactDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleUpdateContact} 
                disabled={updateContactMutation.isPending}
              >
                {updateContactMutation.isPending ? "Updating..." : "Update Contact"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
