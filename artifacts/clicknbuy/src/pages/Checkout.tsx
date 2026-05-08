import { useState } from "react";
import { useLocation } from "wouter";
import { CheckCircle2, MapPin, ShoppingBag } from "lucide-react";
import { useGetCart, getGetCartQueryKey, useCreateOrder, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);

  const { data: cartItems, isLoading } = useGetCart();
  const createOrder = useCreateOrder();

  if (!isAuthenticated) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to checkout</h2>
        <Button onClick={login}>Sign in</Button>
      </main>
    );
  }

  if (success) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <CheckCircle2 className="h-20 w-20 mx-auto text-green-500 mb-6" />
        <h2 className="text-3xl font-extrabold mb-2">Order Placed!</h2>
        <p className="text-muted-foreground mb-8">
          Your order has been placed successfully. We'll get it to you soon.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          {orderId && (
            <Button variant="outline" onClick={() => setLocation(`/orders/${orderId}`)} data-testid="button-view-order">
              View Order
            </Button>
          )}
          <Button onClick={() => setLocation("/")} data-testid="button-continue-shopping">
            Continue Shopping
          </Button>
        </div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="max-w-xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-40 mb-6" />
        <Skeleton className="h-24 w-full mb-4" />
        <Skeleton className="h-10 w-full" />
      </main>
    );
  }

  if (!cartItems || cartItems.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
        <Button onClick={() => setLocation("/")}>Go Shopping</Button>
      </main>
    );
  }

  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handlePlaceOrder = () => {
    if (!address.trim()) {
      toast({ title: "Address required", description: "Please enter a delivery address", variant: "destructive" });
      return;
    }
    createOrder.mutate(
      { data: { deliveryAddress: address.trim() } },
      {
        onSuccess: (order) => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          setOrderId(order.id);
          setSuccess(true);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to place order", variant: "destructive" });
        },
      }
    );
  };

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold mb-6" data-testid="heading-checkout">Checkout</h1>

      {/* Order summary */}
      <div className="bg-card border border-border rounded-xl p-4 mb-6">
        <h2 className="font-semibold mb-3 text-sm text-muted-foreground uppercase tracking-wide">Order Summary</h2>
        <div className="space-y-2">
          {cartItems.map((item) => (
            <div key={item.id} className="flex justify-between text-sm" data-testid={`row-checkout-${item.id}`}>
              <span className="text-muted-foreground">{item.product.name} x{item.quantity}</span>
              <span className="font-medium">{formatPrice(item.product.price * item.quantity)}</span>
            </div>
          ))}
          <Separator className="my-2" />
          <div className="flex justify-between font-bold">
            <span>Total</span>
            <span className="text-primary" data-testid="text-checkout-total">{formatPrice(subtotal)}</span>
          </div>
        </div>
      </div>

      {/* Delivery address */}
      <div className="space-y-2 mb-6">
        <Label htmlFor="address" className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4" />
          Delivery Address
        </Label>
        <Input
          id="address"
          placeholder="Enter your full delivery address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          data-testid="input-address"
        />
      </div>

      <Button
        size="lg"
        className="w-full"
        onClick={handlePlaceOrder}
        disabled={createOrder.isPending || !address.trim()}
        data-testid="button-place-order"
      >
        {createOrder.isPending ? "Placing order..." : "Place Order"}
      </Button>
    </main>
  );
}
