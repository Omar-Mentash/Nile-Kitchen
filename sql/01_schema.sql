/* NileKitchen - schema for SQL Server (run in SSMS on your local instance).
   WARNING: this script DROPS and recreates all 15 tables, so any data in them is lost. */
IF DB_ID('NileKitchen') IS NULL CREATE DATABASE NileKitchen;
GO
USE NileKitchen;
GO
DROP TABLE IF EXISTS [Return], PurchaseOrderItems, SupplierItems, Invoice, Delivery, Purchase_Order,
    Inventory_Batch, Delivery_Vehicle, Driver, Warehouse, Supplier, Item, Category, Branches, Restaurants;
GO
/* ---------- Customers & catalog ---------- */
CREATE TABLE Restaurants(
  restaurant_id INT IDENTITY(1,1) CONSTRAINT PK_Restaurants PRIMARY KEY,
  restaurant_name NVARCHAR(150) NOT NULL,
  commercial_reg_no VARCHAR(50) NULL,
  contact_email VARCHAR(150) NULL,
  created_at DATETIME2 NOT NULL CONSTRAINT DF_Restaurants_created DEFAULT SYSDATETIME());
CREATE UNIQUE INDEX UX_Restaurants_reg ON Restaurants(commercial_reg_no) WHERE commercial_reg_no IS NOT NULL;

CREATE TABLE Branches(
  branch_id INT IDENTITY(1,1) CONSTRAINT PK_Branches PRIMARY KEY,
  restaurant_id INT NOT NULL CONSTRAINT FK_Branches_Restaurants REFERENCES Restaurants(restaurant_id),
  branch_name NVARCHAR(150) NOT NULL,
  city NVARCHAR(100) NULL,
  address NVARCHAR(255) NULL,
  manager_name NVARCHAR(150) NULL,
  phone VARCHAR(30) NULL);
CREATE INDEX IX_Branches_restaurant ON Branches(restaurant_id);

CREATE TABLE Category(
  category_id INT IDENTITY(1,1) CONSTRAINT PK_Category PRIMARY KEY,
  category_name NVARCHAR(100) NOT NULL,
  storage_type VARCHAR(20) NOT NULL CONSTRAINT CK_Category_storage CHECK (storage_type IN ('Dry','Chilled','Frozen')));

CREATE TABLE Item(
  item_id INT IDENTITY(1,1) CONSTRAINT PK_Item PRIMARY KEY,
  category_id INT NOT NULL CONSTRAINT FK_Item_Category REFERENCES Category(category_id),
  sku_code VARCHAR(50) NOT NULL CONSTRAINT UQ_Item_sku UNIQUE,
  item_name NVARCHAR(150) NOT NULL,
  unit_of_measure VARCHAR(20) NULL,
  reorder_level INT NULL CONSTRAINT CK_Item_reorder CHECK (reorder_level >= 0),
  is_perishable BIT NOT NULL CONSTRAINT DF_Item_perishable DEFAULT 0);
CREATE INDEX IX_Item_category ON Item(category_id);

/* ---------- Sourcing & inventory ---------- */
CREATE TABLE Supplier(
  supplier_id INT IDENTITY(1,1) CONSTRAINT PK_Supplier PRIMARY KEY,
  supplier_name NVARCHAR(150) NOT NULL,
  contact_phone VARCHAR(30) NULL,
  city NVARCHAR(100) NULL,
  rating DECIMAL(3,2) NULL CONSTRAINT CK_Supplier_rating CHECK (rating BETWEEN 0 AND 5));

CREATE TABLE Warehouse(
  warehouse_id INT IDENTITY(1,1) CONSTRAINT PK_Warehouse PRIMARY KEY,
  warehouse_name NVARCHAR(150) NOT NULL,
  city NVARCHAR(100) NULL,
  capacity_pallets INT NULL CONSTRAINT CK_Warehouse_capacity CHECK (capacity_pallets > 0),
  has_cold_storage BIT NOT NULL CONSTRAINT DF_Warehouse_cold DEFAULT 0);

CREATE TABLE Inventory_Batch(
  batch_id INT IDENTITY(1,1) CONSTRAINT PK_Inventory_Batch PRIMARY KEY,
  item_id INT NOT NULL CONSTRAINT FK_Batch_Item REFERENCES Item(item_id),
  warehouse_id INT NOT NULL CONSTRAINT FK_Batch_Warehouse REFERENCES Warehouse(warehouse_id),
  supplier_id INT NOT NULL CONSTRAINT FK_Batch_Supplier REFERENCES Supplier(supplier_id),
  batch_number VARCHAR(50) NOT NULL,
  quantity_available INT NOT NULL CONSTRAINT CK_Batch_qty CHECK (quantity_available >= 0),
  expiry_date DATE NULL,
  received_at DATETIME2 NULL CONSTRAINT DF_Batch_received DEFAULT SYSDATETIME(),
  CONSTRAINT UQ_Batch_batch_item UNIQUE (batch_id, item_id),   -- target of the composite FK from Return
  CONSTRAINT CK_Batch_expiry CHECK (expiry_date IS NULL OR received_at IS NULL OR expiry_date >= CAST(received_at AS DATE)));
CREATE INDEX IX_Batch_item_expiry ON Inventory_Batch(item_id, expiry_date);   -- FEFO lookup
CREATE INDEX IX_Batch_warehouse ON Inventory_Batch(warehouse_id);
CREATE INDEX IX_Batch_supplier ON Inventory_Batch(supplier_id);

CREATE TABLE SupplierItems(
  supplier_id INT NOT NULL CONSTRAINT FK_SI_Supplier REFERENCES Supplier(supplier_id),
  item_id INT NOT NULL CONSTRAINT FK_SI_Item REFERENCES Item(item_id),
  unit_cost DECIMAL(10,2) NOT NULL CONSTRAINT CK_SI_cost CHECK (unit_cost >= 0),
  lead_time_days INT NULL CONSTRAINT CK_SI_lead CHECK (lead_time_days >= 0),
  is_preferred BIT NOT NULL CONSTRAINT DF_SI_pref DEFAULT 0,
  CONSTRAINT PK_SupplierItems PRIMARY KEY (supplier_id, item_id));
CREATE INDEX IX_SI_item ON SupplierItems(item_id);

/* ---------- Ordering & billing ---------- */
CREATE TABLE Purchase_Order(
  po_id INT IDENTITY(1,1) CONSTRAINT PK_Purchase_Order PRIMARY KEY,
  branch_id INT NOT NULL CONSTRAINT FK_PO_Branch REFERENCES Branches(branch_id),
  warehouse_id INT NOT NULL CONSTRAINT FK_PO_Warehouse REFERENCES Warehouse(warehouse_id),
  order_status VARCHAR(20) NOT NULL CONSTRAINT DF_PO_status DEFAULT 'Pending'
    CONSTRAINT CK_PO_status CHECK (order_status IN ('Pending','Confirmed','Dispatched','Delivered','Cancelled')),
  order_date DATETIME2 NOT NULL CONSTRAINT DF_PO_date DEFAULT SYSDATETIME(),
  requested_delivery_date DATE NULL,
  total_amount DECIMAL(12,2) NOT NULL CONSTRAINT DF_PO_total DEFAULT 0 CONSTRAINT CK_PO_total CHECK (total_amount >= 0));
CREATE INDEX IX_PO_branch ON Purchase_Order(branch_id);
CREATE INDEX IX_PO_warehouse ON Purchase_Order(warehouse_id);

CREATE TABLE PurchaseOrderItems(
  po_id INT NOT NULL CONSTRAINT FK_POI_PO REFERENCES Purchase_Order(po_id),
  item_id INT NOT NULL CONSTRAINT FK_POI_Item REFERENCES Item(item_id),
  quantity_ordered INT NOT NULL CONSTRAINT CK_POI_qty CHECK (quantity_ordered > 0),
  unit_price DECIMAL(10,2) NOT NULL CONSTRAINT CK_POI_price CHECK (unit_price >= 0),
  CONSTRAINT PK_PurchaseOrderItems PRIMARY KEY (po_id, item_id));
CREATE INDEX IX_POI_item ON PurchaseOrderItems(item_id);

CREATE TABLE Invoice(
  invoice_id INT IDENTITY(1,1) CONSTRAINT PK_Invoice PRIMARY KEY,
  po_id INT NOT NULL CONSTRAINT FK_Invoice_PO REFERENCES Purchase_Order(po_id) CONSTRAINT UQ_Invoice_PO UNIQUE,  -- 1:1
  supplier_id INT NOT NULL CONSTRAINT FK_Invoice_Supplier REFERENCES Supplier(supplier_id),
  issue_date DATE NOT NULL,
  due_date DATE NULL,
  net_amount DECIMAL(12,2) NOT NULL CONSTRAINT CK_Invoice_net CHECK (net_amount >= 0),
  payment_status VARCHAR(20) NOT NULL CONSTRAINT DF_Invoice_status DEFAULT 'Unpaid'
    CONSTRAINT CK_Invoice_status CHECK (payment_status IN ('Unpaid','Partial','Paid')),
  CONSTRAINT CK_Invoice_dates CHECK (due_date IS NULL OR due_date >= issue_date));
CREATE INDEX IX_Invoice_supplier ON Invoice(supplier_id);

/* ---------- Fulfilment ---------- */
CREATE TABLE Driver(
  driver_id INT IDENTITY(1,1) CONSTRAINT PK_Driver PRIMARY KEY,
  full_name NVARCHAR(150) NOT NULL,
  phone VARCHAR(30) NULL,
  license_number VARCHAR(50) NULL,
  status VARCHAR(20) NOT NULL CONSTRAINT DF_Driver_status DEFAULT 'Available'
    CONSTRAINT CK_Driver_status CHECK (status IN ('Available','On trip','Off duty')));
CREATE UNIQUE INDEX UX_Driver_license ON Driver(license_number) WHERE license_number IS NOT NULL;

CREATE TABLE Delivery_Vehicle(
  vehicle_id INT IDENTITY(1,1) CONSTRAINT PK_Delivery_Vehicle PRIMARY KEY,
  plate_number VARCHAR(20) NOT NULL CONSTRAINT UQ_Vehicle_plate UNIQUE,
  vehicle_type VARCHAR(50) NULL,
  max_load_kg DECIMAL(8,2) NULL CONSTRAINT CK_Vehicle_load CHECK (max_load_kg > 0),
  has_refrigeration BIT NOT NULL CONSTRAINT DF_Vehicle_fridge DEFAULT 0);

CREATE TABLE Delivery(
  delivery_id INT IDENTITY(1,1) CONSTRAINT PK_Delivery PRIMARY KEY,
  po_id INT NOT NULL CONSTRAINT FK_Delivery_PO REFERENCES Purchase_Order(po_id) CONSTRAINT UQ_Delivery_PO UNIQUE,  -- 1:1
  driver_id INT NOT NULL CONSTRAINT FK_Delivery_Driver REFERENCES Driver(driver_id),
  vehicle_id INT NOT NULL CONSTRAINT FK_Delivery_Vehicle REFERENCES Delivery_Vehicle(vehicle_id),
  delivery_status VARCHAR(20) NOT NULL CONSTRAINT DF_Delivery_status DEFAULT 'Scheduled'
    CONSTRAINT CK_Delivery_status CHECK (delivery_status IN ('Scheduled','In transit','Delivered','Failed')),
  dispatched_at DATETIME2 NULL,
  delivered_at DATETIME2 NULL,
  temp_check_ok BIT NOT NULL CONSTRAINT DF_Delivery_temp DEFAULT 0,
  CONSTRAINT CK_Delivery_times CHECK (delivered_at IS NULL OR dispatched_at IS NULL OR delivered_at >= dispatched_at));
CREATE INDEX IX_Delivery_driver ON Delivery(driver_id);
CREATE INDEX IX_Delivery_vehicle ON Delivery(vehicle_id);

/* ---------- Returns ---------- */
CREATE TABLE [Return](
  return_id INT IDENTITY(1,1) CONSTRAINT PK_Return PRIMARY KEY,
  po_id INT NOT NULL CONSTRAINT FK_Return_PO REFERENCES Purchase_Order(po_id),
  item_id INT NOT NULL CONSTRAINT FK_Return_Item REFERENCES Item(item_id),
  batch_id INT NOT NULL,
  quantity_returned INT NOT NULL CONSTRAINT CK_Return_qty CHECK (quantity_returned > 0),
  return_reason NVARCHAR(255) NULL,
  return_action VARCHAR(30) NOT NULL CONSTRAINT DF_Return_action DEFAULT 'Refund'
    CONSTRAINT CK_Return_action CHECK (return_action IN ('Refund','Replace','Credit note')),
  refund_amount DECIMAL(12,2) NOT NULL CONSTRAINT DF_Return_refund DEFAULT 0 CONSTRAINT CK_Return_refund CHECK (refund_amount >= 0),
  return_status VARCHAR(20) NOT NULL CONSTRAINT DF_Return_status DEFAULT 'Pending'
    CONSTRAINT CK_Return_status CHECK (return_status IN ('Pending','Approved','Rejected','Completed')),
  created_at DATETIME2 NOT NULL CONSTRAINT DF_Return_created DEFAULT SYSDATETIME(),
  CONSTRAINT FK_Return_Batch FOREIGN KEY (batch_id, item_id) REFERENCES Inventory_Batch(batch_id, item_id)); -- batch must belong to that item
CREATE INDEX IX_Return_po ON [Return](po_id);
CREATE INDEX IX_Return_item ON [Return](item_id);
CREATE INDEX IX_Return_batch ON [Return](batch_id, item_id);
GO
/* ---------- Keep Purchase_Order.total_amount = SUM(quantity * price) of its lines ---------- */
CREATE OR ALTER TRIGGER trg_POItems_Total ON PurchaseOrderItems AFTER INSERT, UPDATE, DELETE AS
BEGIN
  SET NOCOUNT ON;
  UPDATE po SET total_amount = ISNULL((SELECT SUM(l.quantity_ordered * l.unit_price) FROM PurchaseOrderItems l WHERE l.po_id = po.po_id), 0)
  FROM Purchase_Order po
  WHERE po.po_id IN (SELECT po_id FROM inserted UNION SELECT po_id FROM deleted);
END
GO
