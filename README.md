# NileKitchen Supply – run locally

A Flask API + website that stores its data in a SQL Server database called `NileKitchen`.

## What you need installed
1. **SQL Server** (Express or Developer edition) and **SQL Server Management Studio (SSMS)**
2. **Python 3.9 or newer** (tick "Add Python to PATH" in the installer)
3. **ODBC Driver 18 for SQL Server** (free download from Microsoft)

## Setup (once)
1. **Create the database.** Open SSMS and connect to your SQL Server.
   Open `sql/01_schema.sql` (File → Open → File), press **F5**.
   Then open `sql/02_seed_data.sql` and press **F5** (optional sample data – run it only once).
2. **Set your server name.** Open `app.py` and edit `SERVER=` in the `CONN` string to match the name you
   typed in SSMS' "Connect to Server" box, for example:
   - `SERVER=localhost\\SQLEXPRESS` (named instance – note the doubled backslash in Python)
   - `SERVER=localhost` (default instance)
   Not sure of the name? In SSMS run: `SELECT @@SERVERNAME;`
   Using a SQL login instead of Windows login? Replace `Trusted_Connection=yes;` with `UID=your_user;PWD=your_password;`.
3. **Install the Python packages.** In a terminal inside this folder:
   ```
   pip install -r requirements.txt
   ```

## Run
```
python app.py
```
Open **http://localhost:5000** in your browser. Stop the server with Ctrl+C.

## Troubleshooting
- **"Can't load the data" / can't connect:** check the server name in `app.py`, that SQL Server is running,
  and (for a named instance) that the *SQL Server Browser* service is running.
- **"Data source name not found":** install ODBC Driver 18 (or change `ODBC Driver 18` in `app.py` to the version you have).
- **Certificate/SSL error:** `TrustServerCertificate=yes` is already set; keep it.
- **Re-creating the database:** `01_schema.sql` drops and rebuilds all tables, so it erases data.
