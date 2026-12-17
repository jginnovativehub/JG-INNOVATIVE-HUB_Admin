import React, { useState } from 'react';
import { useFreshData } from '@/hooks/useFreshData';
import { Loader2, MessageSquare, Star, ShieldCheck, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import adminApi, { Feedback as IFeedback } from '@/services/adminApi';
import { useToast } from '@/hooks/use-toast';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface PrivacyGrievance {
  _id: string;
  ticketId: string;
  name: string;
  email: string;
  phone?: string;
  category: string;
  subject: string;
  description: string;
  status: 'submitted' | 'in_review' | 'resolved' | 'escalated';
  resolutionNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

const Feedback = () => {
  const [activeTab, setActiveTab] = useState<'feedback' | 'grievances'>('feedback');
  const [feedback, setFeedback] = useState<IFeedback[]>([]);
  const [grievances, setGrievances] = useState<PrivacyGrievance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedGrievance, setSelectedGrievance] = useState<PrivacyGrievance | null>(null);
  const [grievanceStatus, setGrievanceStatus] = useState<string>('in_review');
  const [resolutionNotes, setResolutionNotes] = useState<string>('');
  const [isUpdatingGrievance, setIsUpdatingGrievance] = useState(false);
  const { toast } = useToast();

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [feedbackData, grievanceData] = await Promise.all([
        adminApi.feedback.getAll(),
        adminApi.privacy.getGrievances(),
      ]);
      setFeedback(feedbackData);
      setGrievances(grievanceData);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to fetch data' });
    } finally {
      setIsLoading(false);
    }
  };

  useFreshData(fetchData, 30000);

  const handleOpenGrievanceModal = (item: PrivacyGrievance) => {
    setSelectedGrievance(item);
    setGrievanceStatus(item.status);
    setResolutionNotes(item.resolutionNotes || '');
  };

  const handleUpdateGrievance = async () => {
    if (!selectedGrievance) return;
    setIsUpdatingGrievance(true);
    try {
      await adminApi.privacy.updateGrievance(selectedGrievance._id, {
        status: grievanceStatus,
        resolutionNotes,
      });
      toast({ title: 'Grievance Updated', description: `Ticket ${selectedGrievance.ticketId} status updated to ${grievanceStatus}.` });
      setSelectedGrievance(null);
      await fetchData();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Update Error', description: error.message || 'Failed to update grievance.' });
    } finally {
      setIsUpdatingGrievance(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <MessageSquare className="w-6 h-6" /> User Feedback & DPDP Grievances
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Monitor customer reviews and resolve statutory DPDP Act personal data complaints.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-2 bg-muted p-1 rounded-lg border border-border">
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'feedback' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('feedback')}
            className="text-xs"
          >
            Website Feedback ({feedback.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'grievances' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('grievances')}
            className="text-xs flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            DPDP Grievances ({grievances.length})
          </Button>
        </div>
      </div>

      {activeTab === 'feedback' ? (
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Device</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feedback.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                        No feedback found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    feedback.map((item) => (
                      <TableRow key={item._id} className="hover:bg-muted/20">
                        <TableCell>
                          {item.user ? (
                            <>
                              <p className="font-semibold">{item.user.name}</p>
                              <p className="text-xs text-muted-foreground">{item.user.email}</p>
                            </>
                          ) : (
                            <Badge variant="outline">Anonymous</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {item.rating} <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm max-w-[400px] whitespace-pre-wrap">{item.message}</p>
                        </TableCell>
                        <TableCell>
                          <p className="text-xs text-muted-foreground max-w-[200px] truncate" title={item.device || 'N/A'}>
                            {item.device || 'N/A'}
                          </p>
                        </TableCell>
                        <TableCell className="text-sm whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead>Ticket ID</TableHead>
                    <TableHead>Complainant</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Subject & Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Registered</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grievances.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                        No DPDP Act grievances filed.
                      </TableCell>
                    </TableRow>
                  ) : (
                    grievances.map((item) => (
                      <TableRow key={item._id} className="hover:bg-muted/20">
                        <TableCell className="font-mono text-xs font-bold text-foreground">
                          {item.ticketId}
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-sm">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.email}</p>
                          {item.phone && <p className="text-xs text-muted-foreground font-mono">{item.phone}</p>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs uppercase">
                            {item.category.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-sm text-foreground">{item.subject}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{item.description}</p>
                          {item.resolutionNotes && (
                            <p className="text-xs text-success mt-1">Resolution: {item.resolutionNotes}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          {item.status === 'resolved' ? (
                            <Badge className="bg-success text-success-foreground text-xs">Resolved</Badge>
                          ) : item.status === 'in_review' ? (
                            <Badge variant="secondary" className="text-xs">In Review</Badge>
                          ) : (
                            <Badge variant="destructive" className="text-xs">Submitted (Pending)</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenGrievanceModal(item)}
                            className="text-xs"
                          >
                            Review & Update
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {/* Review Modal */}
      <Dialog open={Boolean(selectedGrievance)} onOpenChange={(open) => !open && setSelectedGrievance(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              DPDP Grievance Review & Resolution
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Statutory 30-day resolution timeline under Section 13 of the DPDP Act, 2023.
            </DialogDescription>
          </DialogHeader>

          {selectedGrievance && (
            <div className="space-y-4 py-2 text-xs">
              <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
                <p><strong>Ticket ID:</strong> {selectedGrievance.ticketId}</p>
                <p><strong>Complainant:</strong> {selectedGrievance.name} ({selectedGrievance.email})</p>
                <p><strong>Category:</strong> {selectedGrievance.category}</p>
                <p><strong>Subject:</strong> {selectedGrievance.subject}</p>
                <p className="mt-2 text-muted-foreground"><strong>Details:</strong> {selectedGrievance.description}</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-status" className="text-xs">Resolution Status</Label>
                <Select value={grievanceStatus} onValueChange={setGrievanceStatus}>
                  <SelectTrigger id="m-status" className="text-xs">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="submitted">Submitted (Pending Review)</SelectItem>
                    <SelectItem value="in_review">In Review / Under Investigation</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-notes" className="text-xs">Resolution Notes & Actions Taken</Label>
                <Textarea
                  id="m-notes"
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Record steps taken to redress the grievance in compliance with the DPDP Act..."
                  className="text-xs"
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedGrievance(null)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isUpdatingGrievance}
              onClick={handleUpdateGrievance}
              className="text-xs"
            >
              {isUpdatingGrievance ? 'Updating...' : 'Save Resolution'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Feedback;
