import { PageHeader } from "@/components/dashboard/page-header";
import { AdminProfileView } from "@/components/dashboard/admin-profile-view";

export default function AdminProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Profile"
        description="Manage your administrator account information and security settings."
      />
      <AdminProfileView />
    </div>
  );
}
