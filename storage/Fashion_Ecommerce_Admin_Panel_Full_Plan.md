# Fashion E-commerce Admin Panel — Full Plan

**Scope:** Admin panel only for a fashion e-commerce platform with AI Virtual Try-On.  
**Stack:** React + TypeScript, Node.js + Express, MySQL 8+, Redis/worker for background jobs, private object storage.  
**Initial product:** Women's Floral Summer Dress, product code `FLORAL-001`, selected size M.

## 1. Purpose

The admin panel manages the complete store operation:
- Products, categories, collections, brands, images and variants.
- Inventory and stock movement.
- Orders, payments, shipping, returns and refunds.
- Customers and support tickets.
- Coupons, promotions, banners, pages, menus and videos.
- AI Virtual Try-On product configuration, jobs, usage, costs and image deletion.
- Reports, admin users, roles, permissions, settings and audit logs.

## 2. Roles and permissions

| Role | Access |
|---|---|
| Super Admin | Full access |
| Store Manager | Catalog, inventory, orders, reports |
| Product Manager | Products, categories, variants, media |
| Order Manager | Orders, shipping, returns |
| Content Manager | Banners, videos, pages, menus |
| Customer Support | Customer profiles, tickets, limited order view |
| Finance Manager | Payments, refunds, finance reports |
| AI Operations Manager | Try-on configuration, jobs, usage and deletion |
| Analyst | Read-only approved reports |

Permission keys should be granular, e.g. `products.view`, `products.create`, `products.update`, `inventory.adjust`, `orders.update_status`, `payments.refund`, `tryon.configure`, `tryon.retry`, `tryon.delete`, `reports.view`, `admins.manage`. Enforce permissions on every API endpoint, not only in the UI.

## 3. Admin menu tree

```text
Dashboard

Catalog
  All Products
  Add Product
  Categories
  Collections
  Brands / Labels
  Attributes
  Product Variants
  Product Reviews

Inventory
  Stock Overview
  Stock Adjustments
  Low Stock
  Stock Movement History
  Warehouses (optional)

Orders
  All Orders
  Pending / New
  Confirmed
  Processing
  Packed / Ready to Ship
  Shipped
  Delivered
  Cancelled
  Returns
  Refunds

Customers
  All Customers
  Customer Details
  Customer Groups
  Blocked Customers

Marketing
  Coupons
  Promotions
  Discount Rules
  Campaigns
  Newsletter Subscribers

Website Content
  Homepage Sections
  Banners / Sliders
  Shoppable Videos
  Static Pages
  Navigation Menus
  FAQs

AI Virtual Try-On
  Overview
  Try-On Enabled Products
  Garment Reference Images
  Generation Jobs
  Failed Jobs
  Usage & Cost
  Consent Policy
  Retention / Deletion Queue

Support
  Support Tickets
  Contact Messages
  Return Requests

Reports & Analytics
  Sales Reports
  Order Reports
  Product Reports
  Inventory Reports
  Customer Reports
  Payment Reports
  AI Usage Reports

System
  Admin Users
  Roles & Permissions
  Audit Logs
  Payment Settings
  Shipping Settings
  Tax / Fee Settings
  AI Provider Settings
  Notification Settings
  General Settings

My Account
  Profile
  Change Password
  Two-Factor Authentication
  Sign Out
```

Menu items should be permission-filtered. Show badges for pending orders, open tickets and failed AI jobs. Use breadcrumbs, global search, filters, server-side pagination and confirmation dialogs for destructive actions.

## 4. Dashboard

### Summary cards
- Today's sales and total orders.
- Pending orders.
- Total customers.
- Low-stock products.
- Open support tickets.
- Try-on jobs today.
- AI generation failure rate.

### Charts
- Sales by day/week/month.
- Orders by status.
- Top-selling products.
- Revenue by category.
- New vs returning customers.
- Payment method distribution.
- Try-on success/failure and estimated spend.

Dashboard data comes from `orders`, `payments`, `customers`, `product_variants`, `inventory_movements`, `support_tickets`, `tryon_jobs`, and `ai_usage_logs`.

## 5. Database design

Use MySQL 8+, InnoDB, `utf8mb4`, foreign keys, indexes and migrations. Money fields use `DECIMAL`, timestamps are stored consistently in UTC.

### Admin and RBAC
- `admin_users`: id, name, email (unique), password_hash, status, last_login_at, created_at, updated_at.
- `admin_roles`: id, name (unique), description, is_system, created_at.
- `admin_permissions`: id, permission_key (unique), description.
- `admin_role_permissions`: role_id, permission_id; composite primary key.
- `admin_user_roles`: admin_user_id, role_id; composite primary key.
- `admin_audit_logs`: id, admin_user_id, action, entity_type, entity_id, old_values JSON, new_values JSON, ip_address, user_agent, created_at.

### Catalog
- `categories`: id, parent_id nullable, name, slug unique, description, image_url, sort_order, status, timestamps.
- `brands`: id, name, slug unique, logo_url, status.
- `collections`: id, name, slug unique, description, start_at, end_at, status.
- `products`: id, category_id, brand_id nullable, name, slug unique, product_code unique, short_description, description, base_price DECIMAL, sale_price nullable, status, tryon_enabled, featured, created_by, timestamps.
- `product_images`: id, product_id, image_url, image_type (`gallery`, `thumbnail`, `tryon_reference`), alt_text, sort_order, is_primary.
- `product_variants`: id, product_id, sku unique, size_label, colour_name, colour_code, price_override, stock_quantity, status. Add a uniqueness constraint for product + size + colour.
- `product_collections`: product_id, collection_id; composite primary key.
- `product_attributes`: id, name, attribute_type.
- `product_attribute_values`: id, product_id, attribute_id, value.
- `product_reviews`: id, product_id, customer_id, rating, review_text, status, created_at.

### Inventory
- `warehouses` (optional): id, name, address, status.
- `inventory_movements`: id, variant_id, warehouse_id nullable, movement_type (`opening`, `purchase`, `sale`, `return`, `adjustment`), quantity_change, reference_type, reference_id, note, created_by, created_at.

Every stock change must create a movement record. Apply stock updates and movement inserts in one database transaction.

### Customers
- `customers`: id, name, email nullable, phone unique, password_hash nullable, status, timestamps.
- `customer_addresses`: id, customer_id, recipient_name, phone, address_line, district, city, postal_code, is_default.
- `customer_groups`: id, name, description.
- `customer_group_members`: customer_id, group_id; composite primary key.

### Orders and payments
- `orders`: id, order_number unique, customer_id, address_snapshot JSON, subtotal, discount_total, shipping_fee, grand_total, payment_method, payment_status, order_status, customer_note, timestamps.
- `order_items`: id, order_id, product_id, variant_id, product_name_snapshot, sku_snapshot, size_snapshot, colour_snapshot, quantity, unit_price, line_total.
- `order_status_history`: id, order_id, old_status, new_status, note, changed_by_admin_id, created_at.
- `payments`: id, order_id, provider, provider_transaction_id, amount, currency, status, paid_at, created_at.
- `refunds`: id, payment_id, amount, reason, provider_refund_id, status, created_by, created_at.

### Marketing and website content
- `coupons`: id, code unique, discount_type, discount_value, minimum_order_amount, maximum_discount, usage_limit, per_customer_limit, starts_at, ends_at, status.
- `coupon_usages`: id, coupon_id, customer_id, order_id, discount_amount, created_at.
- `banners`: id, title, image_url, mobile_image_url, target_url, position, starts_at, ends_at, status.
- `content_pages`: id, title, slug unique, body, status, published_at, updated_by.
- `videos`: id, title, video_url, thumbnail_url, product_id nullable, sort_order, status.
- `navigation_menus`: id, menu_name, location, status.
- `navigation_menu_items`: id, menu_id, parent_id nullable, label, url, sort_order, status.

### AI Virtual Try-On
- `tryon_products`: id, product_id unique, garment_reference_image_id, provider_key, enabled, created_by, timestamps.
- `tryon_jobs`: id UUID/CHAR(36), customer_id nullable, product_id, variant_id, selected_size, status (`queued`, `processing`, `completed`, `failed`, `deleted`, `expired`), consent_accepted, consent_policy_version, consented_at, source_storage_key, result_storage_key, provider_name, provider_request_id, error_code, created_at, started_at, completed_at, expires_at, deleted_at.
- `ai_usage_logs`: id, tryon_job_id, provider_name, model_name, request_status, estimated_cost DECIMAL, currency, duration_ms, created_at.
- `privacy_deletion_jobs`: id, tryon_job_id, status, attempt_count, last_error, scheduled_at, completed_at.

Do not store customer image bytes or base64 in MySQL. Store private object-storage keys only.

### Support
- `support_tickets`: id, customer_id, order_id nullable, subject, message, priority, status, assigned_admin_id, timestamps.
- `support_ticket_messages`: id, ticket_id, sender_type, sender_id, message, created_at.

## 6. Main data flows

### A. Product creation

```text
Admin login
 -> Catalog > Add Product
 -> Enter name, code, category, description, price
 -> Upload gallery images
 -> Create variants (size, colour, SKU, stock)
 -> Optional: enable Virtual Try-On
      -> choose approved garment reference image
 -> Validate
 -> Save draft
 -> Review
 -> Publish
 -> Storefront product API exposes active product
```

Writes: `products`, `product_images`, `product_variants`, `product_collections`, optionally `tryon_products`, opening `inventory_movements`, and `admin_audit_logs`. Use a transaction for related inserts.

### B. Inventory adjustment

```text
Inventory > Stock Overview
 -> Select variant
 -> Choose adjustment reason/type
 -> Enter quantity change and note
 -> Check permission
 -> Begin transaction
 -> Update variant stock
 -> Insert inventory_movements record
 -> Insert audit log
 -> Commit and refresh view
```

Never silently overwrite stock. Require a reason and responsible admin ID.

### C. Order processing

```text
Customer checkout
 -> Create order and order items
 -> Admin > Orders > Pending
 -> Review items, address and payment
 -> Confirm
 -> Processing
 -> Packed
 -> Shipped (record courier/tracking)
 -> Delivered
```

For every status change, validate allowed transitions, update `orders`, insert `order_status_history`, trigger notification and audit the change. Define one stock deduction policy (e.g. confirmation or allocation) and consistently reverse stock on cancellation/return.

Payment status is separate. Verify provider callbacks/webhooks server-side; never trust a browser redirect as proof of payment.

### D. Try-on product configuration

```text
AI Virtual Try-On > Enabled Products
 -> Select product
 -> Review product imagery
 -> Choose clean garment reference image
 -> Enable try-on
 -> Validate active product + image
 -> Save configuration
 -> Product page displays Try-On action
```

Writes: `tryon_products` and `admin_audit_logs`.

### E. Try-on job monitoring

```text
Customer uploads photo and accepts consent
 -> API validates file, product, variant and consent
 -> Store source image privately
 -> Create tryon_jobs record
 -> Queue worker calls AI provider
 -> Success: save result privately, mark completed
 -> Failure: save safe error code, mark failed
 -> Admin monitors status and usage
 -> Retention worker deletes expired source/result images
```

Admin staff should normally see metadata and status, not customer photos. Any exceptional image access must be permission-controlled and audited.

### F. Banner publishing

```text
Website Content > Banners
 -> Create banner and upload desktop/mobile assets
 -> Set target URL and position
 -> Set schedule
 -> Preview
 -> Publish or schedule
 -> Storefront API returns only active, in-date banners
```

## 7. Admin page data map

| Page | Reads | Writes |
|---|---|---|
| Dashboard | Orders, payments, customers, stock, try-on jobs | None |
| Product list/form | Products, categories, variants, images | Products, images, variants |
| Categories | Categories, product counts | Categories |
| Inventory | Variants, movements | Stock and movement records |
| Orders | Orders, items, payments, history | Order status/history |
| Customers | Customers, addresses, orders | Customer status/notes |
| Coupons | Coupons, usages | Coupons |
| Banners | Banners | Banners |
| Videos | Videos, products | Videos |
| Static pages | Content pages | Content pages |
| Try-on products | Products, reference images | Try-on configuration |
| Try-on jobs | Jobs, usage logs | Retry/delete requests |
| Reports | Aggregated store and AI data | Export jobs |
| Admin users | Admins, roles, permissions | Admins and role assignments |
| Audit logs | Audit events | No direct editing |

## 8. Backend modules and API routes

Suggested folders:

```text
server/src/
  modules/
    auth/
    admins/
    roles/
    dashboard/
    catalog/
    categories/
    collections/
    inventory/
    orders/
    payments/
    customers/
    marketing/
    content/
    tryon/
    support/
    reports/
    settings/
    audit/
  middleware/
    authenticateAdmin.js
    authorizePermission.js
    validateRequest.js
    rateLimit.js
    errorHandler.js
  database/
    migrations/
    seeds/
    connection.js
  jobs/
    tryonWorker.js
    imageRetentionWorker.js
    scheduledContentWorker.js
```

Suggested endpoints:

| Method | Endpoint | Permission |
|---|---|---|
| GET | `/admin/dashboard` | dashboard.view |
| GET/POST | `/admin/products` | products.view / products.create |
| GET/PATCH/DELETE | `/admin/products/:id` | matching product permission |
| GET/POST | `/admin/categories` | categories.manage |
| GET | `/admin/inventory` | inventory.view |
| POST | `/admin/inventory/adjustments` | inventory.adjust |
| GET | `/admin/orders` | orders.view |
| PATCH | `/admin/orders/:id/status` | orders.update_status |
| GET | `/admin/customers` | customers.view |
| GET/POST | `/admin/coupons` | marketing.manage |
| GET/POST | `/admin/banners` | content.manage |
| GET/POST | `/admin/videos` | content.manage |
| GET/POST | `/admin/tryon/products` | tryon.configure |
| GET | `/admin/tryon/jobs` | tryon.view |
| POST | `/admin/tryon/jobs/:id/retry` | tryon.retry |
| DELETE | `/admin/tryon/jobs/:id` | tryon.delete |
| GET | `/admin/reports/:type` | reports.view |
| GET/POST | `/admin/users` | admins.manage |
| GET | `/admin/audit-logs` | audit_logs.view |

Every route must validate input, enforce permissions, and audit sensitive mutations.

## 9. Business rules

1. A product cannot be published without required information and valid variants.
2. Try-On can only be enabled when an approved garment reference image exists.
3. Variant SKUs must be unique.
4. Stock must not become negative unless backorders are explicitly supported.
5. Order totals are calculated server-side from current prices and discount rules.
6. Payment success requires verified provider confirmation.
7. Order status transitions must follow an allowed state machine.
8. Refunds require permission and a reason.
9. Every stock change creates an inventory movement.
10. Try-on retries are limited to eligible failed jobs and protected against duplicate charges.
11. Customer images remain private and are deleted according to retention policy.
12. Sensitive admin actions are written to audit logs.

## 10. Reports

- Sales: gross/net sales, date range, category/product, average order value, discounts/refunds.
- Orders: status distribution, cancellation/return rate, delivery completion, processing time.
- Inventory: stock by variant, low stock, movements, fast/slow sellers.
- Customers: new/returning, order frequency, lifetime value (define formula).
- AI: job volume, success/failure/expiry, average duration, provider/model, estimated spend.

Reports should support date filters and CSV export. Restrict exports containing personal or financial data.

## 11. Notifications

Admin alerts:
- New order and payment failure.
- Low stock.
- Return request and new support ticket.
- AI provider failure spike.
- AI spending threshold reached.
- Scheduled content publish failure.

Customer notifications (email/SMS/approved messaging):
- Order confirmation.
- Payment status.
- Shipping/delivery updates.
- Return/refund updates.
- Try-on completion/failure where opted in.

## 12. Security and operational controls

- HTTPS and secure admin sessions.
- Password hashing and optional/required 2FA for privileged roles.
- RBAC enforced in backend middleware.
- Rate limiting and login throttling.
- CSRF protection for cookie-based sessions.
- Parameterized SQL and request validation.
- Private object storage and short-lived signed URLs.
- Never log passwords, API keys, image bytes, base64 or full payment credentials.
- Audit product, order, refund, settings, role and AI operations.
- Daily database backups and tested restore procedure.
- Monitoring for API errors, queue depth, failed jobs and provider spend.
- Retention/deletion worker with retry handling.

## 13. Development phases

| Phase | Modules | Acceptance criteria |
|---|---|---|
| 1 | Admin login, RBAC, shell | Secure login and permission-filtered menu |
| 2 | Categories, products, variants, media | Create and publish products |
| 3 | Inventory | Traceable stock adjustments |
| 4 | Orders and payments | Process orders with history |
| 5 | Customers and support | Support staff can handle requests |
| 6 | Marketing and content | Manage coupons, banners, videos, pages |
| 7 | AI Virtual Try-On | Configure products and monitor jobs |
| 8 | Reports, settings, audit | Operational visibility and traceability |
| 9 | Hardening | Security, performance, backup/restore tests |

**Recommended MVP order:** RBAC → dashboard shell → categories/products → images/variants → inventory → orders → try-on configuration/jobs → content → reports/settings.

## 14. Launch checklist

- [ ] Admin login and permissions tested.
- [ ] All API routes enforce permissions.
- [ ] Product CRUD, variants and image uploads work.
- [ ] Inventory movement history is complete.
- [ ] Order status history is complete.
- [ ] Payment callbacks are verified server-side.
- [ ] Try-on requires approved reference image.
- [ ] Try-on job metadata is private and access-controlled.
- [ ] Retry and deletion actions are permission-controlled.
- [ ] Image retention/deletion is implemented and tested.
- [ ] Sensitive actions are audited.
- [ ] Reports and exports are permission-controlled.
- [ ] Database backup and restore are tested.
- [ ] Monitoring and alerts are configured.
- [ ] Admin panel is responsive on desktop and tablet.

## 15. Admin layout wireframe

```text
+------------------------------------------------------------------+
| THE STYLE EDIT ADMIN    Search...       Notifications     Admin  |
+----------------------+-------------------------------------------+
| Dashboard            | Breadcrumb / Page title                    |
| Catalog              |                                           |
|  Products            | Summary cards                              |
|  Categories          | +----------+ +----------+ +----------+    |
|  Collections         | | Sales    | | Orders   | | Low Stock|    |
| Inventory            | +----------+ +----------+ +----------+    |
| Orders               |                                           |
| Customers            | Charts / filters / data tables             |
| Marketing            |                                           |
| Website Content      |                                           |
| AI Virtual Try-On    |                                           |
| Support              |                                           |
| Reports              |                                           |
| System               |                                           |
+----------------------+-------------------------------------------+
```

**Final recommendation:** Build the admin MVP around secure RBAC, catalog, inventory and order operations first. Add AI Try-On configuration and monitoring as a dedicated module. Keep customer images private, separate job metadata from image files, and audit every sensitive operation.
