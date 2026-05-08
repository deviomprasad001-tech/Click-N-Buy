import { useParams, useLocation } from "wouter";
import { ArrowLeft, Package, MapPin } from "lucide-react";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { formatPrice } from "@/lib/currency";

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
  PAID: "bg-blue-100 text-blue-700 border-blue-200",
  PROCESSING: "bg-purple-100 text-purple-700 border-purple-200",
  DELIVERED: "bg-green-100 text-green-700 border-green-200",
  CANCELLED: "bg-red-100 text-red-700 border-red-200",
};

const statusSteps = ["PENDING", "PAID", "PROCESSING", "DELIVERED"];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();

  const orderId = parseInt(id ?? "0", 10);
  const { data: order, isLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  if (!isAuthenticated) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view order</h2>
        <Button onClick={login}>Sign in</Button>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Skeleton className="h-6 w-32 mb-6" />
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-32 w-full mb-4" />
        <Skeleton className="h-24 w-full" />
      </main>
    );
  }

  if (!order) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Order not found</h2>
        <Button onClick={() => setLocation("/orders")}>My Orders</Button>
      </main>
    );
  }

  const stepIdx = statusSteps.indexOf(order.status);

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <Button variant="ghost" size="sm" onClick={() => setLocation("/orders")} className="mb-6 -ml-1 gap-1.5" data-testid="button-back">
        <ArrowLeft className="h-4 w-4" />
        My Orders
      </Button>

      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <h1 className="text-2xl font-extrabold" data-testid="heading-order">Order #{order.id}</h1>
        <span
          className={`text-sm px-3 py-1 rounded-full border font-medium ${statusColors[order.status] ?? ""}`}
          data-testid="badge-status"
        >
          {order.status}
        </span>
      </div>

      {/* Progress bar for non-cancelled */}
      {order.status !== "CANCELLED" && (
        <div className="flex items-center gap-1 mb-6">
          {statusSteps.map((step, i) => (
            <div key={step} className="flex items-center flex-1">
              <div className={`h-2 w-full rounded-full transition-colors ${
                i <= stepIdx ? "bg-primary" : "bg-muted"
              }`} />
              {i < statusSteps.length - 1 && (
                <div className={`h-2 w-2 rounded-full mx-1 shrink-0 ${
                  i < stepIdx ? "bg-primary" : "bg-muted"
                }`} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Date & address */}
      <div className="bg-muted/50 rounded-xl p-4 mb-6 space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Ordered:</span>
          <span className="font-medium" data-testid="text-order-date">
            {new Date(order.orderDate).toLocaleString("en-US", {
              dateStyle: "medium", timeStyle: "short",
            })}
          </span>
        </div>
        <div className="flex items-start gap-2 text-sm">
          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          <span data-testid="text-address">{order.deliveryAddress}</span>
        </div>
      </div>

      {/* Items */}
      <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">Items</h2>
      <div className="space-y-3 mb-6">
        {order.orderItems.map((item) => (
          <div key={item.id} className="flex items-center gap-3" data-testid={`row-item-${item.id}`}>
            <div className="w-12 h-12 bg-muted rounded-lg overflow-hidden shrink-0">
              {item.product.imageLink ? (
                <img src={item.product.imageLink} alt={item.product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">📦</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate" data-testid={`text-item-name-${item.id}`}>
                {item.product.name}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatPrice(item.price)} x {item.quantity}
              </div>
            </div>
            <div className="font-semibold text-sm shrink-0" data-testid={`text-item-total-${item.id}`}>
              {formatPrice(item.price * item.quantity)}
            </div>
          </div>
        ))}
      </div>

      <Separator className="mb-4" />
      <div className="flex justify-between text-lg font-bold">
        <span>Total</span>
        <span className="text-primary" data-testid="text-order-total">{formatPrice(order.totalAmount)}</span>
      </div>
    </main>
  );
}
