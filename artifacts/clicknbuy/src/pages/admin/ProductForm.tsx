import { useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetProduct,
  getGetProductQueryKey,
  useCreateProduct,
  useUpdateProduct,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price: z.coerce.number().min(0, "Price must be non-negative"),
  stock: z.coerce.number().int().min(0, "Stock must be non-negative"),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  imageLink: z.string().url("Must be a valid URL").or(z.literal("")),
});

type ProductFormData = z.infer<typeof productSchema>;

export default function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isEdit = !!id;
  const productId = id ? parseInt(id, 10) : 0;

  const { data: product, isLoading } = useGetProduct(productId, {
    query: { enabled: isEdit && !!productId, queryKey: getGetProductQueryKey(productId) },
  });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      stock: 0,
      description: "",
      category: "",
      imageLink: "",
    },
  });

  useEffect(() => {
    if (product && isEdit) {
      form.reset({
        name: product.name,
        price: product.price,
        stock: product.stock,
        description: product.description,
        category: product.category,
        imageLink: product.imageLink ?? "",
      });
    }
  }, [product, isEdit]);

  if (!isAuthenticated || user?.role !== "ADMIN") {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold">Access Denied</h2>
      </main>
    );
  }

  const onSubmit = (data: ProductFormData) => {
    const body = {
      name: data.name,
      price: data.price,
      stock: data.stock,
      description: data.description,
      category: data.category,
      ...(data.imageLink ? { imageLink: data.imageLink } : {}),
    };

    const invalidate = () => {
      const params = { page: 0, size: 100, sort: "name" as const, direction: "asc" as const };
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey(params) });
    };

    if (isEdit) {
      updateProduct.mutate({ id: productId, data: body }, {
        onSuccess: () => {
          invalidate();
          toast({ title: "Product updated" });
          setLocation("/admin/products");
        },
        onError: () => toast({ title: "Error", description: "Failed to update product", variant: "destructive" }),
      });
    } else {
      createProduct.mutate({ data: body }, {
        onSuccess: () => {
          invalidate();
          toast({ title: "Product created" });
          setLocation("/admin/products");
        },
        onError: () => toast({ title: "Error", description: "Failed to create product", variant: "destructive" }),
      });
    }
  };

  if (isEdit && isLoading) {
    return (
      <main className="max-w-xl mx-auto px-4 py-8">
        <Skeleton className="h-6 w-32 mb-6" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full mb-4 rounded-xl" />
        ))}
      </main>
    );
  }

  const isPending = createProduct.isPending || updateProduct.isPending;

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-6 py-8">
      <Button variant="ghost" size="sm" onClick={() => setLocation("/admin/products")} className="mb-6 -ml-1 gap-1.5" data-testid="button-back">
        <ArrowLeft className="h-4 w-4" />
        Products
      </Button>

      <h1 className="text-2xl font-extrabold mb-6" data-testid="heading-product-form">
        {isEdit ? "Edit Product" : "Add Product"}
      </h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Product Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Wireless Headphones" {...field} data-testid="input-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price ($)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" min="0" {...field} data-testid="input-price" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="stock"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Stock</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" {...field} data-testid="input-stock" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Electronics, Clothing, Books" {...field} data-testid="input-category" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea placeholder="Describe your product..." rows={3} {...field} data-testid="input-description" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="imageLink"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Image URL (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="https://example.com/image.jpg" {...field} data-testid="input-image" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full" disabled={isPending} data-testid="button-submit">
            {isPending ? (isEdit ? "Saving..." : "Creating...") : (isEdit ? "Save Changes" : "Create Product")}
          </Button>
        </form>
      </Form>
    </main>
  );
}
