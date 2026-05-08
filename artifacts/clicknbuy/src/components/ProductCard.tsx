import { Link } from "wouter";
import { ShoppingCart, Package } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useAddToCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/currency";

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  description: string;
  imageLink: string | null;
  category: string;
}

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const addToCart = useAddToCart();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      login();
      return;
    }
    addToCart.mutate(
      { data: { productId: product.id, quantity: 1 } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Added to cart", description: product.name });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to add to cart", variant: "destructive" });
        },
      }
    );
  };

  return (
    <Link href={`/products/${product.id}`} data-testid={`card-product-${product.id}`}>
      <div className="group bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer h-full flex flex-col">
        {/* Image */}
        <div className="relative aspect-square bg-muted overflow-hidden">
          {product.imageLink ? (
            <img
              src={product.imageLink}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <Package className="h-16 w-16 opacity-30" />
            </div>
          )}
          <div className="absolute top-2 left-2">
            <Badge variant="secondary" className="text-xs" data-testid={`badge-category-${product.id}`}>
              {product.category}
            </Badge>
          </div>
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <span className="text-sm font-semibold text-muted-foreground">Out of Stock</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors" data-testid={`text-product-name-${product.id}`}>
            {product.name}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1 flex-1">
            {product.description}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-lg font-bold text-primary" data-testid={`text-price-${product.id}`}>
              {formatPrice(product.price)}
            </span>
            <Button
              size="sm"
              onClick={handleAddToCart}
              disabled={product.stock === 0 || addToCart.isPending}
              className="gap-1.5 shrink-0"
              data-testid={`button-add-cart-${product.id}`}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
          {product.stock > 0 && product.stock <= 5 && (
            <p className="text-xs text-orange-500 mt-1" data-testid={`text-stock-${product.id}`}>
              Only {product.stock} left!
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
