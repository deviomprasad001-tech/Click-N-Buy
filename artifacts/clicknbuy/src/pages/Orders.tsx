import { useLocation, Link } from "wouter";
import { Package, ChevronRight } from "lucide-react";
import { useListOrders } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/currency";

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
  PAID: "bg-blue-100 text-blue-700 border-blue-200",
  PROCESSING: "bg-purple-100 text-purple-700 border-purple-200",
  DELIVERED: "bg-green-100 text-green-700 border-green-200",
  CANCELLED: "bg-red-100 text-red-700 border-red-200",
};

export default function Orders() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const { data: orders, isLoading } = useListOrders();

  if (!isAuthenticated) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view orders</h2>
        <Button onClick={login}>Sign in</Button>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-40 mb-6" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full mb-3 rounded-xl" />
        ))}
      </main>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">No orders yet</h2>
        <p className="text-muted-foreground mb-6">Start shopping to place your first order</p>
        <Button onClick={() => setLocation("/")}>Browse Products</Button>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold mb-6" data-testid="heading-orders">My Orders</h1>
      <div className="space-y-3">
        {orders.map((order) => (
          <Link href={`/orders/${order.id}`} key={order.id}>
            <div
              className="bg-card border border-border rounded-xl p-4 hover:shadow-sm hover:border-primary/30 transition-all cursor-pointer flex items-center justify-between gap-4"
              data-testid={`row-order-${order.id}`}
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm" data-testid={`text-order-id-${order.id}`}>Order #{order.id}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusColors[order.status] ?? ""}`}
                    data-testid={`badge-order-status-${order.id}`}
                  >
                    {order.status}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(order.orderDate).toLocaleDateString("en-US", {
                    year: "numeric", month: "short", day: "numeric",
                  })}
                </span>
                <span className="text-xs text-muted-foreground">
                  {order.orderItems.length} item{order.orderItems.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-primary" data-testid={`text-order-total-${order.id}`}>
                  {formatPrice(order.totalAmount)}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
