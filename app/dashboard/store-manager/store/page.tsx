import { ImagePlus, MapPin, Store } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export default function ManagerStorePage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Store"
        description="Store profile, contact details and availability."
        actions={
          <Button
            type="button"
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Save changes
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Store details</CardTitle>
            <CardDescription>
              Shown to customers on your store page and products.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="store-name">Store name</Label>
              <Input id="store-name" name="storeName" placeholder="Your store name" />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="store-description">Description</Label>
              <Textarea
                id="store-description"
                name="description"
                rows={3}
                placeholder="What makes your store special?"
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="store-address">Address</Label>
              <Input
                id="store-address"
                name="address"
                placeholder="Street, area, city"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="store-manager">Assigned manager</Label>
              <Input id="store-manager" value="" placeholder="—" readOnly disabled />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="store-phone">Contact number</Label>
              <Input
                id="store-phone"
                name="phone"
                type="tel"
                placeholder="+880 1XXX-XXXXXX"
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3 sm:col-span-2">
              <div className="grid gap-0.5">
                <Label htmlFor="store-active">Store open for orders</Label>
                <p className="text-xs text-muted-foreground">
                  Close the store to pause new orders without hiding products.
                </p>
              </div>
              <Switch id="store-active" name="isActive" defaultChecked />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Store image</CardTitle>
              <CardDescription>Banner shown on your store page.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-8 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ImagePlus aria-hidden="true" className="size-5" />
                </span>
                <p className="text-sm font-medium">Upload a store image</p>
                <Button type="button" variant="outline" size="sm">
                  Choose file
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store aria-hidden="true" className="size-4.5 text-primary" />
                Store summary
              </CardTitle>
              <CardDescription>Key figures for your store.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="secondary">Open</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Store ID</span>
                <span className="font-medium tabular-nums">—</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Products</span>
                <span className="font-medium tabular-nums">—</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Joined</span>
                <span className="font-medium">—</span>
              </div>
              <p className="flex items-start gap-2 border-t pt-3 text-xs text-muted-foreground">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0"
                />
                Customers see this store when browsing the shop.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
