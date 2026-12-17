import { PageHeader } from "@/components/dashboard/page-header";
import { ProfileView } from "@/components/dashboard/profile-view";

export default function ManagerProfilePage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Profile"
        description="Manage your store manager account information and security settings."
      />
      <ProfileView />
    </div>
  );
}
