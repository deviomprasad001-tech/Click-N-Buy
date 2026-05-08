import { useLocation } from "wouter";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import { useGetCart, getGetCartQueryKey, useUpdateCartItem, useRemoveFromCart, useClearCart } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: cartItems, isLoading } = useGetCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveFromCart();
  const clearCart = useClearCart();

  if (!isAuthenticated) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view your cart</h2>
        <p className="text-muted-foreground mb-6">Your cart items are saved when you sign in</p>
        <Button onClick={login}>Sign in</Button>
      </main>
    );
  }

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });

  const handleQuantity = (id: number, quantity: number) => {
    if (quantity < 1) return;
    updateItem.mutate({ id, data: { quantity } }, {
      onSuccess: invalidate,
      onError: () => toast({ title: "Error", description: "Failed to update quantity", variant: "destructive" }),
    });
  };

  const handleRemove = (id: number) => {
    removeItem.mutate({ id }, {
      onSuccess: invalidate,
      onError: () => toast({ title: "Error", description: "Failed to remove item", variant: "destructive" }),
    });
  };

  const handleClear = () => {
    clearCart.mutate(undefined, {
      onSuccess: invalidate,
    });
  };

  const subtotal = cartItems?.reduce((sum, item) => sum + item.product.price * item.quantity, 0) ?? 0;

  if (isLoading) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-32 mb-6" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-4 py-4">
            <Skeleton className="w-20 h-20 rounded-lg shrink-0" />
            <div className="flex-1 flex flex-col gap-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-8 w-28" />
            </div>
          </div>
        ))}
      </main>
    );
  }

  if (!cartItems || cartItems.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
        <p className="text-muted-foreground mb-6">Add some products to get started</p>
        <Button onClick={() => setLocation("/")}>Continue Shopping</Button>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-extrabold" data-testid="heading-cart">Your Cart</h1>
        <Button variant="ghost" size="sm" onClick={handleClear} className="text-muted-foreground gap-1.5" data-testid="button-clear-cart">
          <Trash2 className="h-4 w-4" />
          Clear all
        </Button>
      </div>

      <div className="space-y-1">
        {cartItems.map((item) => (
          <div key={item.id} className="flex gap-4 py-4" data-testid={`row-cart-${item.id}`}>
            <div className="w-20 h-20 bg-muted rounded-lg overflow-hidden shrink-0">
              {item.product.imageLink ? (
                <img src={item.product.imageLink} alt={item.product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-2xl">📦</div>
              )}
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-sm leading-tight" data-testid={`text-cart-name-${item.id}`}>
                  {item.product.name}
                </span>
                <button
                  onClick={() => handleRemove(item.id)}
                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                  data-testid={`button-remove-${item.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <span className="text-primary font-bold text-sm" data-testid={`text-cart-price-${item.id}`}>
                {formatPrice(item.product.price)}
              </span>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center border border-border rounded-lg overflow-hidden">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-none"
                    onClick={() => handleQuantity(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1 || updateItem.isPending}
                    data-testid={`button-decrease-${item.id}`}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-8 text-center text-sm font-semibold" data-testid={`text-quantity-${item.id}`}>
                    {item.quantity}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-none"
                    onClick={() => handleQuantity(item.id, item.quantity + 1)}
                    disabled={updateItem.isPending}
                    data-testid={`button-increase-${item.id}`}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <span className="text-sm text-muted-foreground">
                  = {formatPrice(item.product.price * item.quantity)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Separator className="my-4" />

      {/* Summary */}
      <div className="space-y-2 mb-6">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Subtotal ({cartItems.length} items)</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Shipping</span>
          <span className="text-green-600 font-medium">Free</span>
        </div>
        <Separator />
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span data-testid="text-total">{formatPrice(subtotal)}</span>
        </div>
      </div>

      <Button size="lg" className="w-full gap-2" onClick={() => setLocation("/checkout")} data-testid="button-checkout">
        Proceed to Checkout
        <ArrowRight className="h-4 w-4" />
      </Button>
    </main>
  );
}
