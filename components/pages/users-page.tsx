"use client"

import type { User, Organization } from "@/lib/types"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { UsersIcon, Mail, Shield, CheckCircle, XCircle, Building2, AlertCircle, Loader2, Search, Eye, EyeOff } from "lucide-react"
import { roleLabels, rolePermissions } from "@/lib/role-config"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"

interface UsersPageProps {
  user: User
}

export function UsersPage({ user }: UsersPageProps) {
  const [users, setUsers] = useState<any[]>([])
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [selectedOrgId, setSelectedOrgId] = useState<string>("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false)
  const [selectedRole, setSelectedRole] = useState<string>("")
  const [isActivating, setIsActivating] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    organizationId: "",
    role: "",
  })
  const [showPassword, setShowPassword] = useState(false)

  const isAdmin = user.role === "ADMIN" || rolePermissions[user.role]?.canManageUsers

  useEffect(() => {
    fetchUsers()
    if (isAdmin) {
      fetchOrganizations()
    }
  }, [isAdmin, filterStatus])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const url = filterStatus !== "all" ? `/api/users?status=${filterStatus}` : '/api/users'
      const res = await fetch(url)
      const data = await res.json()
        if (data.success) {
          setUsers(data.data || [])
        }
    } catch (err) {
      console.error('Failed to fetch users:', err)
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('/api/organizations?status=active')
      const data = await res.json()
      if (data.success) {
        setOrganizations(data.data || [])
      }
    } catch (err) {
      console.error('Failed to fetch organizations:', err)
    }
  }

  const handleActivateUser = async (userId: string) => {
    setIsActivating(true)
    try {
      const res = await fetch(`/api/users?id=${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User activated successfully')
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to activate user')
      }
    } catch (err) {
      toast.error('Failed to activate user')
    } finally {
      setIsActivating(false)
    }
  }

  const handleLinkOrganization = async () => {
    if (!selectedUser || !selectedOrgId) {
      toast.error('Please select an organization')
      return
    }

    setIsActivating(true)
    try {
      const res = await fetch(`/api/users?id=${selectedUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: selectedOrgId }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User linked to organization successfully')
        setIsDialogOpen(false)
        setSelectedUser(null)
        setSelectedOrgId("")
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to link user')
      }
    } catch (err) {
      toast.error('Failed to link user to organization')
    } finally {
      setIsActivating(false)
    }
  }

  const handleDeactivateUser = async (userId: string) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return

    try {
      const res = await fetch(`/api/users?id=${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'inactive' }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User deactivated successfully')
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to deactivate user')
      }
    } catch (err) {
      toast.error('Failed to deactivate user')
    }
  }

  const handleChangeRole = async (userId: string, newRole: string) => {
    if (!confirm(`Are you sure you want to change this user's role to ${roleLabels[newRole as keyof typeof roleLabels]}?`)) return

    try {
      const res = await fetch(`/api/users?id=${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User role updated successfully')
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to update user role')
      }
    } catch (err) {
      toast.error('Failed to update user role')
    }
  }

  const handleCreateUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password || !newUser.organizationId || !newUser.role) {
      toast.error('Please fill in all required fields')
      return
    }

    if (newUser.password.length < 8) {
      toast.error('Password must be at least 8 characters long')
      return
    }

    setIsActivating(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User created successfully')
        setIsCreateDialogOpen(false)
        setNewUser({ name: "", email: "", phone: "", password: "", organizationId: "", role: "" })
        setShowPassword(false)
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to create user')
      }
    } catch (err) {
      toast.error('Failed to create user')
    } finally {
      setIsActivating(false)
    }
  }

  const handleEditUser = async () => {
    if (!editingUser || !editingUser.id) return

    setIsActivating(true)
    try {
      const res = await fetch(`/api/users?id=${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editingUser.name,
          phone: editingUser.phone,
        }),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User updated successfully')
        setIsEditDialogOpen(false)
        setEditingUser(null)
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to update user')
      }
    } catch (err) {
      toast.error('Failed to update user')
    } finally {
      setIsActivating(false)
    }
  }

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) return

    try {
      const res = await fetch(`/api/users?id=${userId}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (data.success) {
        toast.success('User deleted successfully')
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to delete user')
      }
    } catch (err) {
      toast.error('Failed to delete user')
    }
  }

  // Filter users by search term
  const filteredUsers = users.filter((u) => {
    const matchesSearch = !searchTerm || 
      u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === "all" || u.status === filterStatus
    return matchesSearch && matchesStatus
  })

  const pendingUsers = users.filter(u => u.status === 'pending')
  const activeUsers = users.filter(u => u.status === 'active')
  const inactiveUsers = users.filter(u => u.status === 'inactive')

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold">Users</h2>
          <p className="text-muted-foreground mt-1">View system users</p>
        </div>
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You don't have permission to manage users. Contact an administrator for access.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">User Management</h2>
          <p className="text-muted-foreground mt-1">Manage system users, roles, and organizations</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <UsersIcon className="h-4 w-4 mr-2" />
              Create User
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
              <DialogDescription>Add a new user to the system</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="john@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Password *</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Create a password (min 8 characters)"
                    required
                    autoComplete="new-password"
                    className="h-11 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-11 px-3 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Password must be at least 8 characters long</p>
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  type="tel"
                  value={newUser.phone}
                  onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                  placeholder="+233 XX XXX XXXX"
                />
              </div>
              <div className="space-y-2">
                <Label>Organization *</Label>
                <Select value={newUser.organizationId} onValueChange={(value) => setNewUser({ ...newUser, organizationId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select organization" />
                  </SelectTrigger>
                  <SelectContent>
                    {organizations.map((org) => (
                      <SelectItem key={org.id} value={org.id}>
                        {org.name} ({org.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Role *</Label>
                <Select value={newUser.role} onValueChange={(value) => setNewUser({ ...newUser, role: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(roleLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateUser} disabled={isActivating || !newUser.name || !newUser.email || !newUser.password || !newUser.organizationId || !newUser.role}>
                {isActivating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create User'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search users by name or email..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <Tabs defaultValue="all" onValueChange={setFilterStatus}>
        <TabsList>
          <TabsTrigger value="all">All Users ({users.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pendingUsers.length})</TabsTrigger>
          <TabsTrigger value="active">Active ({activeUsers.length})</TabsTrigger>
          <TabsTrigger value="inactive">Inactive ({inactiveUsers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value={filterStatus} className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  {searchTerm ? `No users found matching "${searchTerm}"` : "No users found"}
                </p>
              </CardContent>
            </Card>
          ) : (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredUsers.map((u) => (
                <Card key={u.id} className={u.status === 'pending' ? 'border-orange-500' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-primary/10 p-2 rounded">
                    <UsersIcon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                          <CardTitle className="text-lg">{u.name || 'Unknown'}</CardTitle>
                          <CardDescription className="text-xs">{u.email}</CardDescription>
                  </div>
                </div>
                      <div className="flex flex-col gap-1 items-end">
                {u.id === user.id && <Badge variant="secondary">You</Badge>}
                        <Badge 
                          variant={
                            u.status === 'active' ? 'default' : 
                            u.status === 'pending' ? 'destructive' : 
                            'outline'
                          }
                        >
                          {u.status}
                        </Badge>
                      </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="outline">{roleLabels[u.role as keyof typeof roleLabels] || u.role}</Badge>
                </div>
                      {u.organizationId ? (
                <div className="flex items-center gap-2 text-sm">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground text-xs truncate">
                            {organizations.find(o => o.id === u.organizationId)?.name || 'Linked'}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-orange-600">
                          <AlertCircle className="h-4 w-4" />
                          <span className="text-xs">No organization</span>
                        </div>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex flex-col gap-2">
                        <Dialog open={isEditDialogOpen && editingUser?.id === u.id} onOpenChange={(open) => {
                          setIsEditDialogOpen(open)
                          if (open) {
                            setEditingUser(u)
                          } else {
                            setEditingUser(null)
                          }
                        }}>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => setEditingUser(u)}
                            >
                              <Mail className="h-4 w-4 mr-2" />
                              Edit User
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit User</DialogTitle>
                              <DialogDescription>
                                Update user information for {u.name}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label>Full Name</Label>
                                <Input
                                  value={editingUser?.name || ""}
                                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                                  required
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Email</Label>
                                <Input
                                  type="email"
                                  value={editingUser?.email || ""}
                                  disabled
                                  className="bg-muted"
                                />
                                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                              </div>
                              <div className="space-y-2">
                                <Label>Phone</Label>
                                <Input
                                  type="tel"
                                  value={editingUser?.phone || ""}
                                  onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleEditUser} disabled={isActivating || !editingUser?.name}>
                                {isActivating ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Updating...
                                  </>
                                ) : (
                                  'Update User'
                                )}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        {u.status === 'pending' && (
                          <Button 
                            size="sm" 
                            onClick={() => handleActivateUser(u.id)}
                            disabled={isActivating}
                            className="w-full"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Activate
                          </Button>
                        )}
                        {!u.organizationId && (
                          <Dialog open={isDialogOpen && selectedUser?.id === u.id} onOpenChange={(open) => {
                            setIsDialogOpen(open)
                            if (open) {
                              setSelectedUser(u)
                            } else {
                              setSelectedUser(null)
                              setSelectedOrgId("")
                            }
                          }}>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full"
                                onClick={() => setSelectedUser(u)}
                              >
                                <Building2 className="h-4 w-4 mr-2" />
                                Link Organization
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Link User to Organization</DialogTitle>
                                <DialogDescription>
                                  Select an organization for {u.name}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                  <Label>Organization</Label>
                                  <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select organization" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {organizations.map((org) => (
                                        <SelectItem key={org.id} value={org.id}>
                                          {org.name} ({org.type})
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <DialogFooter>
                                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                  Cancel
                                </Button>
                                <Button onClick={handleLinkOrganization} disabled={isActivating || !selectedOrgId}>
                                  {isActivating ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                      Linking...
                                    </>
                                  ) : (
                                    'Link Organization'
                                  )}
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        )}
                        {u.status === 'active' && u.id !== user.id && (
                          <>
                            <Dialog open={isRoleDialogOpen && selectedUser?.id === u.id} onOpenChange={(open) => {
                              setIsRoleDialogOpen(open)
                              if (open) {
                                setSelectedUser(u)
                                setSelectedRole(u.role)
                              } else {
                                setSelectedUser(null)
                                setSelectedRole("")
                              }
                            }}>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="w-full"
                                  onClick={() => {
                                    setSelectedUser(u)
                                    setSelectedRole(u.role)
                                  }}
                                >
                                  <Shield className="h-4 w-4 mr-2" />
                                  Change Role
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Change User Role</DialogTitle>
                                  <DialogDescription>
                                    Update role for {u.name}
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="space-y-2">
                                    <Label>Role</Label>
                                    <Select value={selectedRole} onValueChange={setSelectedRole}>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select role" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {Object.entries(roleLabels).map(([value, label]) => (
                                          <SelectItem key={value} value={value}>
                                            {label}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                </div>
              </div>
                                <DialogFooter>
                                  <Button variant="outline" onClick={() => setIsRoleDialogOpen(false)}>
                                    Cancel
                                  </Button>
                                  <Button onClick={() => {
                                    handleChangeRole(u.id, selectedRole)
                                    setIsRoleDialogOpen(false)
                                  }} disabled={isActivating || !selectedRole || selectedRole === u.role}>
                                    {isActivating ? (
                                      <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Updating...
                                      </>
                                    ) : (
                                      'Update Role'
                                    )}
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                            <Button 
                              variant="destructive" 
                              size="sm" 
                              onClick={() => handleDeactivateUser(u.id)}
                              className="w-full"
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Deactivate
                            </Button>
                            {u.id !== user.id && (
                              <Button 
                                variant="destructive" 
                                size="sm" 
                                onClick={() => handleDeleteUser(u.id, u.name || u.email)}
                                className="w-full"
                              >
                                <XCircle className="h-4 w-4 mr-2" />
                                Delete User
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    )}
            </CardContent>
          </Card>
        ))}
      </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
