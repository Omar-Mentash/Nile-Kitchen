"""NileKitchen Supply - Flask API + static front end.  Run:  python app.py  ->  http://localhost:5000"""
import os, re, datetime, decimal
from contextlib import contextmanager
import pyodbc
from flask import Flask, jsonify, request, abort

# --- Connection: SERVER is the named instance localhost\SQLSERVER (or set the NK_CONN environment variable) ---
CONN = os.getenv("NK_CONN") or (
    "DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost\\SQLSERVER;DATABASE=NileKitchen;"
    "Trusted_Connection=yes;TrustServerCertificate=yes;")
# SQL login instead of Windows login:  ...;UID=your_user;PWD=your_password;TrustServerCertificate=yes;

app = Flask(__name__, static_folder="static", static_url_path="")

# table -> (primary-key columns, has IDENTITY pk, writable columns)   (order = dependency order)
T = {
 "Restaurants":        (["restaurant_id"], True, ["restaurant_name","commercial_reg_no","contact_email","created_at"]),
 "Branches":           (["branch_id"], True, ["restaurant_id","branch_name","city","address","manager_name","phone"]),
 "Category":           (["category_id"], True, ["category_name","storage_type"]),
 "Item":               (["item_id"], True, ["category_id","sku_code","item_name","unit_of_measure","reorder_level","is_perishable"]),
 "Supplier":           (["supplier_id"], True, ["supplier_name","contact_phone","city","rating"]),
 "Warehouse":          (["warehouse_id"], True, ["warehouse_name","city","capacity_pallets","has_cold_storage"]),
 "Inventory_Batch":    (["batch_id"], True, ["item_id","warehouse_id","supplier_id","batch_number","quantity_available","expiry_date","received_at"]),
 "SupplierItems":      (["supplier_id","item_id"], False, ["supplier_id","item_id","unit_cost","lead_time_days","is_preferred"]),
 "Purchase_Order":     (["po_id"], True, ["branch_id","warehouse_id","order_status","order_date","requested_delivery_date","total_amount"]),
 "PurchaseOrderItems": (["po_id","item_id"], False, ["po_id","item_id","quantity_ordered","unit_price"]),
 "Invoice":            (["invoice_id"], True, ["po_id","supplier_id","issue_date","due_date","net_amount","payment_status"]),
 "Driver":             (["driver_id"], True, ["full_name","phone","license_number","status"]),
 "Delivery_Vehicle":   (["vehicle_id"], True, ["plate_number","vehicle_type","max_load_kg","has_refrigeration"]),
 "Delivery":           (["delivery_id"], True, ["po_id","driver_id","vehicle_id","delivery_status","dispatched_at","delivered_at","temp_check_ok"]),
 "Return":             (["return_id"], True, ["po_id","item_id","batch_id","quantity_returned","return_reason","return_action","refund_amount","return_status","created_at"]),
}
DATETIME_COLS = {"created_at","order_date","received_at","dispatched_at","delivered_at"}
DERIVED = {"Purchase_Order": {"total_amount"}}   # maintained by the SQL trigger, never written by the API


@contextmanager
def cursor():
    cn = pyodbc.connect(CONN)
    try:
        yield cn.cursor()
        cn.commit()
    except Exception:
        cn.rollback()
        raise
    finally:
        cn.close()


def to_json(v):
    if isinstance(v, datetime.datetime): return v.strftime("%Y-%m-%dT%H:%M")
    if isinstance(v, datetime.date): return v.isoformat()
    if isinstance(v, decimal.Decimal): return float(v)
    if isinstance(v, bool): return int(v)
    return v


def fetch(cur, sql, args=()):
    cur.execute(sql, args)
    cols = [c[0] for c in cur.description]
    return [{c: to_json(v) for c, v in zip(cols, row)} for row in cur.fetchall()]


def table(t):
    if t not in T: abort(404)
    return T[t]


def clean(t, data):
    """Keep only known columns, turn '' into None, normalise datetime strings for SQL Server."""
    out = {}
    for c in table(t)[2]:
        if c not in data or c in DERIVED.get(t, ()): continue
        v = data[c]
        if v == "": v = None
        if isinstance(v, str) and c in DATETIME_COLS:
            v = v.replace("T", " ") + (":00" if len(v) == 16 else "")
        out[c] = v
    return out


def key_values(t, k):
    pk = table(t)[0]
    try:
        vals = [int(x) for x in k.split("-")]
    except ValueError:
        abort(404)
    if len(vals) != len(pk): abort(404)
    return vals


@app.get("/")
def home():
    return app.send_static_file("index.html")


@app.get("/api/all")
def get_all():
    with cursor() as cur:
        return jsonify({t: fetch(cur, f"SELECT * FROM [{t}] ORDER BY {', '.join(f'[{p}]' for p in T[t][0])}") for t in T})


@app.post("/api/<t>")
def create(t):
    # None values are skipped so the column DEFAULTs (status, created_at...) apply
    d = {c: v for c, v in clean(t, request.get_json(force=True)).items() if v is not None}
    if not d: return jsonify(error="No data received."), 400
    with cursor() as cur:
        cur.execute(f"SET NOCOUNT ON; INSERT INTO [{t}] ({', '.join(f'[{c}]' for c in d)}) "
                    f"VALUES ({', '.join('?' * len(d))}); SELECT CAST(SCOPE_IDENTITY() AS INT);", list(d.values()))
        new_id = cur.fetchone()[0]
    return jsonify(id=new_id), 201


@app.put("/api/<t>/<k>")
def update(t, k):
    pk = table(t)[0]
    d = {c: v for c, v in clean(t, request.get_json(force=True)).items() if c not in pk}
    if not d: return jsonify(error="No data received."), 400
    with cursor() as cur:
        cur.execute(f"UPDATE [{t}] SET {', '.join(f'[{c}]=?' for c in d)} WHERE {' AND '.join(f'[{p}]=?' for p in pk)}",
                    [*d.values(), *key_values(t, k)])
        if cur.rowcount == 0: abort(404)
    return jsonify(ok=True)


@app.delete("/api/<t>/<k>")
def remove(t, k):
    pk = table(t)[0]
    with cursor() as cur:
        cur.execute(f"DELETE FROM [{t}] WHERE {' AND '.join(f'[{p}]=?' for p in pk)}", key_values(t, k))
        if cur.rowcount == 0: abort(404)
    return jsonify(ok=True)


@app.errorhandler(pyodbc.Error)
def sql_error(e):
    msg = str(e)
    app.logger.error(msg)
    state = e.args[0] if e.args else ""
    if state in ("08001", "28000", "IM002", "HYT00", "08S01"):
        return jsonify(error="Can't connect to SQL Server. Check the connection string in app.py and that the server is running."), 503
    if "REFERENCE constraint" in msg:
        return jsonify(error="Can't delete: other records still depend on this one."), 409
    if "FOREIGN KEY constraint" in msg:
        return jsonify(error="One of the selected related records doesn't exist (or the batch doesn't belong to that item)."), 409
    if "UNIQUE KEY" in msg or "unique index" in msg or "duplicate key" in msg:
        return jsonify(error="A record with the same unique value already exists."), 409
    if m := re.search(r'CHECK constraint "([^"]+)"', msg):
        return jsonify(error=f"A value breaks the rule {m.group(1)}."), 400
    if m := re.search(r"NULL into column '([^']+)'", msg):
        return jsonify(error=f"“{m.group(1)}” is required."), 400
    return jsonify(error="Database error. See the server console for details."), 500


@app.errorhandler(404)
def not_found(e):
    return (jsonify(error="Not found."), 404) if request.path.startswith("/api/") else (e.get_response())


if __name__ == "__main__":
    app.run(debug=True)
