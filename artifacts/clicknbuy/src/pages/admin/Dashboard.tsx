import { useLocation } from "wouter";
import { TrendingUp, ShoppingBag, Package, Users, ArrowRight, BarChart3 } from "lucide-react";
import { useGetAdminStats } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/currency";

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  PAID: "bg-blue-100 text-blue-700",
  PROCESSING: "bg-purple-100 text-purple-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { data: stats, isLoading } = useGetAdminStats();

  if (!isAuthenticated || user?.role !== "ADMIN") {
    return (
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <BarChart3 className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
        <p className="text-muted-foreground">You need admin privileges to view this page.</p>
      </main>
    );
  }

  const statCards = [
    { label: "Total Revenue", value: stats ? formatPrice(stats.totalRevenue) : "—", icon: TrendingUp, color: "text-green-600" },
    { label: "Total Orders", value: stats?.totalOrders ?? "—", icon: ShoppingBag, color: "text-blue-600" },
    { label: "Total Products", value: stats?.totalProducts ?? "—", icon: Package, color: "text-primary" },
    { label: "Total Users", value: stats?.totalUsers ?? "—", icon: Users, color: "text-purple-600" },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight" data-testid="heading-admin">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your store</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setLocation("/admin/products")} data-testid="button-manage-products">
            Manage Products
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
          <Button size="sm" onClick={() => setLocation("/admin/orders")} data-testid="button-manage-orders">
            View Orders
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((card) => (
          <div key={card.label} className="bg-card border border-border rounded-xl p-5" data-testid={`card-stat-${card.label.replace(/\s+/g, "-").toLowerCase()}`}>
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-8 rounded-lg mb-3" />
                <Skeleton className="h-7 w-24 mb-1" />
                <Skeleton className="h-4 w-20" />
              </>
            ) : (
              <>
                <div className={`${card.color} mb-3`}>
                  <card.icon className="h-7 w-7" />
                </div>
                <div className="text-2xl font-extrabold">{card.value}</div>
                <div className="text-sm text-muted-foreground mt-0.5">{card.label}</div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Orders by status */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Orders by Status</h2>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {(stats?.ordersByStatus ?? []).map((s) => (
                <div key={s.status} className="flex items-center justify-between gap-2" data-testid={`row-status-${s.status}`}>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[s.status] ?? "bg-muted text-muted-foreground"}`}>
                    {s.status}
                  </span>
                  <div className="flex-1 mx-2">
                    <div
                      className="h-2 bg-primary rounded-full"
                      style={{ width: `${Math.min(100, (s.count / (stats?.totalOrders || 1)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold w-6 text-right">{s.count}</span>
                </div>
              ))}
              {(!stats?.ordersByStatus || stats.ordersByStatus.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-4">No orders yet</p>
              )}
            </div>
          )}
        </div>

        {/* Recent orders */}
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recent Orders</h2>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/admin/orders")}>
              View all
            </Button>
          </div>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {(stats?.recentOrders ?? []).map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between text-sm cursor-pointer hover:bg-muted/50 rounded-lg px-2 py-1.5 transition-colors"
                  onClick={() => setLocation(`/admin/orders`)}
                  data-testid={`row-recent-order-${order.id}`}
                >
                  <div>
                    <span className="font-medium">Order #{order.id}</span>
                    <span className="text-muted-foreground ml-2 text-xs">
                      {new Date(order.orderDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[order.status] ?? ""}`}>
                      {order.status}
                    </span>
                    <span className="font-semibold text-primary">{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>
              ))}
              {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-4">No orders yet</p>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
