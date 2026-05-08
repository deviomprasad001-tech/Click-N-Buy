import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, ShoppingCart, Package, Minus, Plus } from "lucide-react";
import { useGetProduct, getGetProductQueryKey, useAddToCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [quantity, setQuantity] = useState(1);

  const productId = parseInt(id ?? "0", 10);
  const { data: product, isLoading } = useGetProduct(productId, {
    query: { enabled: !!productId, queryKey: getGetProductQueryKey(productId) },
  });
  const addToCart = useAddToCart();

  const handleAddToCart = () => {
    if (!isAuthenticated) { login(); return; }
    addToCart.mutate(
      { data: { productId: productId, quantity } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Added to cart", description: `${product?.name} x${quantity}` });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to add to cart", variant: "destructive" });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-10">
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-16 text-center">
        <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold">Product not found</h2>
        <Button onClick={() => setLocation("/")} className="mt-4">Back to Shop</Button>
      </main>
    );
  }

  const inStock = product.stock > 0;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="mb-6 -ml-1 gap-1.5" data-testid="button-back">
        <ArrowLeft className="h-4 w-4" />
        Back to Shop
      </Button>

      <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
        {/* Image */}
        <div className="aspect-square bg-muted rounded-2xl overflow-hidden" data-testid="img-product">
          {product.imageLink ? (
            <img src={product.imageLink} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="h-24 w-24 text-muted-foreground opacity-30" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <Badge variant="secondary" className="w-fit mb-3" data-testid="badge-category">
            {product.category}
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground mb-2" data-testid="text-product-name">
            {product.name}
          </h1>
          <div className="text-3xl font-bold text-primary mb-4" data-testid="text-price">
            {formatPrice(product.price)}
          </div>

          <p className="text-muted-foreground leading-relaxed mb-6" data-testid="text-description">
            {product.description}
          </p>

          {/* Stock */}
          <div className="mb-6" data-testid="text-stock">
            {!inStock ? (
              <Badge variant="destructive">Out of Stock</Badge>
            ) : product.stock <= 5 ? (
              <Badge variant="outline" className="text-orange-500 border-orange-300">
                Only {product.stock} left in stock
              </Badge>
            ) : (
              <Badge variant="outline" className="text-green-600 border-green-300">
                In Stock ({product.stock} available)
              </Badge>
            )}
          </div>

          {/* Quantity */}
          {inStock && (
            <div className="flex items-center gap-3 mb-6">
              <span className="text-sm font-medium text-muted-foreground">Quantity:</span>
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-none"
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  data-testid="button-decrease"
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <span className="w-10 text-center text-sm font-semibold" data-testid="text-quantity">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-none"
                  onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  data-testid="button-increase"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          <Button
            size="lg"
            className="gap-2 w-full sm:w-auto"
            onClick={handleAddToCart}
            disabled={!inStock || addToCart.isPending}
            data-testid="button-add-to-cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {!isAuthenticated ? "Sign in to Buy" : inStock ? "Add to Cart" : "Out of Stock"}
          </Button>
        </div>
      </div>
    </main>
  );
}
