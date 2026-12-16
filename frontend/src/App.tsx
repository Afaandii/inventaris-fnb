import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { CategoriesPage } from "@/pages/CategoriesPage";
import { CategoryFormPage } from "@/pages/categories/CategoryFormPage";
import { CategoryDetailPage } from "@/pages/categories/CategoryDetailPage";
import { IngredientsPage } from "@/pages/IngredientsPage";
import { IngredientFormPage } from "@/pages/ingredients/IngredientFormPage";
import { IngredientDetailPage } from "@/pages/ingredients/IngredientDetailPage";
import { OutletsPage } from "@/pages/OutletsPage";
import { OutletFormPage } from "@/pages/outlets/OutletFormPage";
import { OutletDetailPage } from "@/pages/outlets/OutletDetailPage";
import { WirehousesPage } from "@/pages/WirehousesPage";
import { WirehouseFormPage } from "@/pages/wirehouses/WirehouseFormPage";
import { WirehouseDetailPage } from "@/pages/wirehouses/WirehouseDetailPage";
import { SuppliersPage } from "@/pages/SuppliersPage";
import { SupplierFormPage } from "@/pages/suppliers/SupplierFormPage";
import { SupplierDetailPage } from "@/pages/suppliers/SupplierDetailPage";
import { UnitsPage } from "@/pages/UnitsPage";
import { UnitFormPage } from "@/pages/units/UnitFormPage";
import { UnitDetailPage } from "@/pages/units/UnitDetailPage";
import { RolesPage } from "@/pages/RolesPage";
import { RoleFormPage } from "@/pages/roles/RoleFormPage";
import { RoleDetailPage } from "@/pages/roles/RoleDetailPage";
import { UsersPage } from "@/pages/UsersPage";
import { UserFormPage } from "@/pages/users/UserFormPage";
import { UserDetailPage } from "@/pages/users/UserDetailPage";
import { StokBalancesPage } from "@/pages/StokBalancesPage";
import { StokBalanceDetailPage } from "@/pages/stokBalances/StokBalanceDetailPage";
import { StokMovementsPage } from "@/pages/StokMovementsPage";
import { StokMovementDetailPage } from "@/pages/stokMovements/StokMovementDetailPage";
import { StokAdjustmentsPage } from "@/pages/StokAdjustmentsPage";
import { StokAdjustmentFormPage } from "@/pages/stokAdjustments/StokAdjustmentFormPage";
import { StokAdjustmentDetailPage } from "@/pages/stokAdjustments/StokAdjustmentDetailPage";
import { StokTransfersPage } from "@/pages/StokTransfersPage";
import { StokTransferFormPage } from "@/pages/stokTransfers/StokTransferFormPage";
import { StokTransferDetailPage } from "@/pages/stokTransfers/StokTransferDetailPage";
import { StokOpnamesPage } from "@/pages/StokOpnamesPage";
import { StokOpnameFormPage } from "@/pages/stokOpnames/StokOpnameFormPage";
import { StokOpnameDetailPage } from "@/pages/stokOpnames/StokOpnameDetailPage";
import { WastesPage } from "@/pages/WastesPage";
import { WasteFormPage } from "@/pages/wastes/WasteFormPage";
import { WasteDetailPage } from "@/pages/wastes/WasteDetailPage";
import { ProductsPage } from "@/pages/ProductsPage";
import { ProductFormPage } from "@/pages/products/ProductFormPage";
import { ProductDetailPage } from "@/pages/products/ProductDetailPage";
import { ProductVariantsPage } from "@/pages/ProductVariantsPage";
import { ProductVariantFormPage } from "@/pages/productVariants/ProductVariantFormPage";
import { ProductVariantDetailPage } from "@/pages/productVariants/ProductVariantDetailPage";
import { RecipesPage } from "@/pages/RecipesPage";
import { RecipeFormPage } from "@/pages/recipes/RecipeFormPage";
import { RecipeDetailPage } from "@/pages/recipes/RecipeDetailPage";
import { RecipeItemsPage } from "@/pages/RecipeItemsPage";
import { RecipeItemFormPage } from "@/pages/recipeItems/RecipeItemFormPage";
import { RecipeItemDetailPage } from "@/pages/recipeItems/RecipeItemDetailPage";
import { MenuItemsPage } from "@/pages/MenuItemsPage";
import { MenuItemFormPage } from "@/pages/menuItems/MenuItemFormPage";
import { MenuItemDetailPage } from "@/pages/menuItems/MenuItemDetailPage";
import { ProductionsPage } from "@/pages/ProductionsPage";
import { ProductionFormPage } from "@/pages/productions/ProductionFormPage";
import { ProductionDetailPage } from "@/pages/productions/ProductionDetailPage";
import { PurchaseOrdersPage } from "@/pages/PurchaseOrdersPage";
import { PurchaseOrderFormPage } from "@/pages/purchaseOrders/PurchaseOrderFormPage";
import { PurchaseOrderDetailPage } from "@/pages/purchaseOrders/PurchaseOrderDetailPage";
import { SalesOrdersPage } from "@/pages/SalesOrdersPage";
import { SalesOrderFormPage } from "@/pages/salesOrders/SalesOrderFormPage";
import { SalesOrderDetailPage } from "@/pages/salesOrders/SalesOrderDetailPage";
import { PaymentsPage } from "@/pages/PaymentsPage";
import { PaymentFormPage } from "@/pages/payments/PaymentFormPage";
import { PaymentDetailPage } from "@/pages/payments/PaymentDetailPage";
import { SalesOrderItemsPage } from "@/pages/SalesOrderItemsPage";
import { SalesOrderItemDetailPage } from "@/pages/salesOrderItems/SalesOrderItemDetailPage";
import { useTheme } from "@/hooks/useTheme";

// Route Definitions
const MASTER_ROUTES = [
  // Categories Management Routes
  {
    path: "/master/categories",
    element: (navigate: (path: string) => void) => (
      <CategoriesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/categories/create",
    element: (navigate: (path: string) => void) => (
      <CategoryFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/categories/edit/:id",
    element: (navigate: (path: string) => void) => (
      <CategoryFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/categories/detail/:id",
    element: (navigate: (path: string) => void) => (
      <CategoryDetailPage onNavigate={navigate} />
    ),
  },
  // Ingredients Management Routes
  {
    path: "/master/ingredients",
    element: (navigate: (path: string) => void) => (
      <IngredientsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/ingredients/create",
    element: (navigate: (path: string) => void) => (
      <IngredientFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/ingredients/edit/:id",
    element: (navigate: (path: string) => void) => (
      <IngredientFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/ingredients/detail/:id",
    element: (navigate: (path: string) => void) => (
      <IngredientDetailPage onNavigate={navigate} />
    ),
  },
  // Outlets Management Routes
  {
    path: "/master/outlets",
    element: (navigate: (path: string) => void) => (
      <OutletsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/outlets/create",
    element: (navigate: (path: string) => void) => (
      <OutletFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/outlets/edit/:id",
    element: (navigate: (path: string) => void) => (
      <OutletFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/outlets/detail/:id",
    element: (navigate: (path: string) => void) => (
      <OutletDetailPage onNavigate={navigate} />
    ),
  },
  // Wirehouses / Warehouses Management Routes
  {
    path: "/master/warehouses",
    element: (navigate: (path: string) => void) => (
      <WirehousesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/warehouses/create",
    element: (navigate: (path: string) => void) => (
      <WirehouseFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/warehouses/edit/:id",
    element: (navigate: (path: string) => void) => (
      <WirehouseFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/warehouses/detail/:id",
    element: (navigate: (path: string) => void) => (
      <WirehouseDetailPage onNavigate={navigate} />
    ),
  },
  // Alias routes for /master/wirehouses
  {
    path: "/master/wirehouses",
    element: (navigate: (path: string) => void) => (
      <WirehousesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/wirehouses/create",
    element: (navigate: (path: string) => void) => (
      <WirehouseFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/wirehouses/edit/:id",
    element: (navigate: (path: string) => void) => (
      <WirehouseFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/wirehouses/detail/:id",
    element: (navigate: (path: string) => void) => (
      <WirehouseDetailPage onNavigate={navigate} />
    ),
  },
  // Suppliers Management Routes
  {
    path: "/master/suppliers",
    element: (navigate: (path: string) => void) => (
      <SuppliersPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/suppliers/create",
    element: (navigate: (path: string) => void) => (
      <SupplierFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/suppliers/edit/:id",
    element: (navigate: (path: string) => void) => (
      <SupplierFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/suppliers/detail/:id",
    element: (navigate: (path: string) => void) => (
      <SupplierDetailPage onNavigate={navigate} />
    ),
  },
  // Units Management Routes
  {
    path: "/master/units",
    element: (navigate: (path: string) => void) => (
      <UnitsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/units/create",
    element: (navigate: (path: string) => void) => (
      <UnitFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/units/edit/:id",
    element: (navigate: (path: string) => void) => (
      <UnitFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/units/detail/:id",
    element: (navigate: (path: string) => void) => (
      <UnitDetailPage onNavigate={navigate} />
    ),
  },
  // Roles Management Routes
  {
    path: "/master/roles",
    element: (navigate: (path: string) => void) => (
      <RolesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/roles/create",
    element: (navigate: (path: string) => void) => (
      <RoleFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/roles/edit/:id",
    element: (navigate: (path: string) => void) => (
      <RoleFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/roles/detail/:id",
    element: (navigate: (path: string) => void) => (
      <RoleDetailPage onNavigate={navigate} />
    ),
  },
  // Users Management Routes
  {
    path: "/master/users",
    element: (navigate: (path: string) => void) => (
      <UsersPage onNavigate={navigate} />
    ),
  },
  {
    path: "/master/users/create",
    element: (navigate: (path: string) => void) => (
      <UserFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/users/edit/:id",
    element: (navigate: (path: string) => void) => (
      <UserFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/master/users/detail/:id",
    element: (navigate: (path: string) => void) => (
      <UserDetailPage onNavigate={navigate} />
    ),
  },
];

// Inventory Routes
const INVENTORY_ROUTES = [
  {
    path: "/inventory/stok-balances",
    element: (navigate: (path: string) => void) => (
      <StokBalancesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-balances/detail/:id",
    element: (navigate: (path: string) => void) => (
      <StokBalanceDetailPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-movements",
    element: (navigate: (path: string) => void) => (
      <StokMovementsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-movements/detail/:id",
    element: (navigate: (path: string) => void) => (
      <StokMovementDetailPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-adjustments",
    element: (navigate: (path: string) => void) => (
      <StokAdjustmentsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-adjustments/create",
    element: (navigate: (path: string) => void) => (
      <StokAdjustmentFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-adjustments/detail/:id",
    element: (navigate: (path: string) => void) => (
      <StokAdjustmentDetailPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-transfers",
    element: (navigate: (path: string) => void) => (
      <StokTransfersPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-transfers/create",
    element: (navigate: (path: string) => void) => (
      <StokTransferFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-transfers/detail/:id",
    element: (navigate: (path: string) => void) => (
      <StokTransferDetailPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-opnames",
    element: (navigate: (path: string) => void) => (
      <StokOpnamesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-opnames/create",
    element: (navigate: (path: string) => void) => (
      <StokOpnameFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/stok-opnames/detail/:id",
    element: (navigate: (path: string) => void) => (
      <StokOpnameDetailPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/wastes",
    element: (navigate: (path: string) => void) => (
      <WastesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/wastes/create",
    element: (navigate: (path: string) => void) => (
      <WasteFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/inventory/wastes/detail/:id",
    element: (navigate: (path: string) => void) => (
      <WasteDetailPage onNavigate={navigate} />
    ),
  },
];

// Product Routes
const PRODUCT_ROUTES = [
  {
    path: "/product/products",
    element: (navigate: (path: string) => void) => (
      <ProductsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/product/products/create",
    element: (navigate: (path: string) => void) => (
      <ProductFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/products/edit/:id",
    element: (navigate: (path: string) => void) => (
      <ProductFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/products/detail/:id",
    element: (navigate: (path: string) => void) => (
      <ProductDetailPage onNavigate={navigate} />
    ),
  },
  // Product Variants Routes
  {
    path: "/product/product-variants",
    element: (navigate: (path: string) => void) => (
      <ProductVariantsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/product/product-variants/create",
    element: (navigate: (path: string) => void) => (
      <ProductVariantFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/product-variants/edit/:id",
    element: (navigate: (path: string) => void) => (
      <ProductVariantFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/product-variants/detail/:id",
    element: (navigate: (path: string) => void) => (
      <ProductVariantDetailPage onNavigate={navigate} />
    ),
  },
  // Recipes Routes
  {
    path: "/product/recipes",
    element: (navigate: (path: string) => void) => (
      <RecipesPage onNavigate={navigate} />
    ),
  },
  {
    path: "/product/recipes/create",
    element: (navigate: (path: string) => void) => (
      <RecipeFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/recipes/edit/:id",
    element: (navigate: (path: string) => void) => (
      <RecipeFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/recipes/detail/:id",
    element: (navigate: (path: string) => void) => (
      <RecipeDetailPage onNavigate={navigate} />
    ),
  },
  // Recipe Items Routes
  {
    path: "/product/recipe-items",
    element: (navigate: (path: string) => void) => (
      <RecipeItemsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/product/recipe-items/create",
    element: (navigate: (path: string) => void) => (
      <RecipeItemFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/recipe-items/edit/:id",
    element: (navigate: (path: string) => void) => (
      <RecipeItemFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/recipe-items/detail/:id",
    element: (navigate: (path: string) => void) => (
      <RecipeItemDetailPage onNavigate={navigate} />
    ),
  },
  // Menu Items Routes
  {
    path: "/product/menu-items",
    element: (navigate: (path: string) => void) => (
      <MenuItemsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/product/menu-items/create",
    element: (navigate: (path: string) => void) => (
      <MenuItemFormPage mode="create" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/menu-items/edit/:id",
    element: (navigate: (path: string) => void) => (
      <MenuItemFormPage mode="edit" onNavigate={navigate} />
    ),
  },
  {
    path: "/product/menu-items/detail/:id",
    element: (navigate: (path: string) => void) => (
      <MenuItemDetailPage onNavigate={navigate} />
    ),
  },
];

// Production Routes
const PRODUCTION_ROUTES = [
  {
    path: "/production/productions",
    element: (navigate: (path: string) => void) => (
      <ProductionsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/production/productions/create",
    element: (navigate: (path: string) => void) => (
      <ProductionFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/production/productions/detail/:id",
    element: (navigate: (path: string) => void) => (
      <ProductionDetailPage onNavigate={navigate} />
    ),
  },
];

// Purchasing Routes
const PURCHASING_ROUTES = [
  {
    path: "/purchasing/purchase-orders",
    element: (navigate: (path: string) => void) => (
      <PurchaseOrdersPage onNavigate={navigate} />
    ),
  },
  {
    path: "/purchasing/purchase-orders/create",
    element: (navigate: (path: string) => void) => (
      <PurchaseOrderFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/purchasing/purchase-orders/detail/:id",
    element: (navigate: (path: string) => void) => (
      <PurchaseOrderDetailPage onNavigate={navigate} />
    ),
  },
];

// Sales Routes
const SALES_ROUTES = [
  {
    path: "/sales/sales-orders",
    element: (navigate: (path: string) => void) => (
      <SalesOrdersPage onNavigate={navigate} />
    ),
  },
  {
    path: "/sales/sales-orders/create",
    element: (navigate: (path: string) => void) => (
      <SalesOrderFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/sales/sales-orders/detail/:id",
    element: (navigate: (path: string) => void) => (
      <SalesOrderDetailPage onNavigate={navigate} />
    ),
  },
  // Payments Routes
  {
    path: "/sales/payments",
    element: (navigate: (path: string) => void) => (
      <PaymentsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/sales/payments/create",
    element: (navigate: (path: string) => void) => (
      <PaymentFormPage onNavigate={navigate} />
    ),
  },
  {
    path: "/sales/payments/detail/:id",
    element: (navigate: (path: string) => void) => (
      <PaymentDetailPage onNavigate={navigate} />
    ),
  },
  // Sales Order Items Routes (Read-only Ledger)
  {
    path: "/sales/sales-order-items",
    element: (navigate: (path: string) => void) => (
      <SalesOrderItemsPage onNavigate={navigate} />
    ),
  },
  {
    path: "/sales/sales-order-items/detail/:id",
    element: (navigate: (path: string) => void) => (
      <SalesOrderItemDetailPage onNavigate={navigate} />
    ),
  },
];

// App Content
function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <AdminLayout
      currentPath={location.pathname}
      onNavigate={(path) => navigate(path)}
    >
      <Routes>
        {/* Default Redirect */}
        <Route
          path="/"
          element={<Navigate to="/master/categories" replace />}
        />

        {/* Dashboard */}
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Master Data */}
        {MASTER_ROUTES.map(({ path, element }) => (
          <Route key={path} path={path} element={element(navigate)} />
        ))}
        {/* Inventory */}
        {INVENTORY_ROUTES.map(({ path, element }) => (
          <Route key={path} path={path} element={element(navigate)} />
        ))}
        {/* Product */}
        {PRODUCT_ROUTES.map(({ path, element }) => (
          <Route key={path} path={path} element={element(navigate)} />
        ))}
        {/* Production */}
        {PRODUCTION_ROUTES.map(({ path, element }) => (
          <Route key={path} path={path} element={element(navigate)} />
        ))}
        {/* Purchasing */}
        {PURCHASING_ROUTES.map(({ path, element }) => (
          <Route key={path} path={path} element={element(navigate)} />
        ))}
        {/* Sales */}
        {SALES_ROUTES.map(({ path, element }) => (
          <Route key={path} path={path} element={element(navigate)} />
        ))}
        <Route
          path="*"
          element={<Navigate to="/master/categories" replace />}
        />
        {/* Master data End */}
      </Routes>
    </AdminLayout>
  );
}

// App Root
export function App() {
  useTheme();

  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
