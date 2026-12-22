# Panduan Pelatihan Robot Framework Automation — Blackops Web

Dokumentasi ini menjelaskan cara kerja **Robot Framework automation suite** untuk website **Blackops Tactical Registry** (`https://blackops-web-five.vercel.app`), lengkap dengan sistem kontrol eksekusi berbasis **Excel Worksheet** (`test_control.xlsx`).

---

## 1. Arsitektur & Alur Kerja Automation

```mermaid
flowchart LR
    Excel["test_control.xlsx<br/>(TestExecution, Config, PersonnelData)"]
    Runner["run_from_excel.py<br/>(Orchestrator & Result Writer)"]
    Suite["blackops_training.robot<br/>(Test Cases TC01-TC04)"]
    Res["blackops_keywords.resource<br/>(Keywords & XPath Locators)"]
    Lib["ExcelControlLibrary.py<br/>(Custom Robot Library)"]
    Web["https://blackops-web-five.vercel.app<br/>(Next.js + Supabase + RLS)"]
    Report["automation/results/<br/>(report.html, log.html, output.xml)"]

    Excel --> Runner
    Runner --> Suite
    Suite --> Res
    Res --> Lib
    Lib --> Excel
    Res --> Web
    Runner --> Report
    Report --> Runner
    Runner -. "Update PASS/FAIL/SKIPPED" .-> Excel
```

Konsep utama:
- **Keyword-Driven + Data-Driven**: Langkah tes dipisahkan dari data tes dan locator UI.
- **Excel-Controlled Execution**: Peserta pelatihan cukup mengubah dropdown `YES` / `NO` pada kolom `Execute` di `test_control.xlsx` untuk memilih test case mana yang dijalankan—tanpa menyentuh kode `.robot`.
- **Two-Layer Guard**: Baik `run_from_excel.py` maupun keyword `Check Excel Execution Flag` di dalam `.robot` sama-sama membaca flag `Execute` dari Excel, sehingga menjalankan `robot` secara langsung pun tetap menghormati worksheet.

---

## 2. Struktur Direktori

```text
blackops-web/
├── automation/
│   ├── requirements.txt                # Dependensi Python (Robot, Selenium, OpenPyXL)
│   ├── generate_excel.py               # Generator file test_control.xlsx
│   ├── test_control.xlsx               # Worksheet kontrol eksekusi, config, dan data tes
│   ├── run_from_excel.py               # Runner utama (baca Excel -> jalankan Robot -> tulis status)
│   ├── libraries/
│   │   └── ExcelControlLibrary.py      # Custom library Robot Framework pembaca Excel
│   ├── resources/
│   │   └── blackops_keywords.resource  # Kumpulan keyword reusable & locator DOM
│   ├── tests/
│   │   └── blackops_training.robot     # Daftar test case (TC01–TC04)
│   └── results/                        # Output otomatis (report.html, log.html, output.xml)
└── guide/
    └── robot-framework-automation.md   # Dokumentasi ini
```

> Catatan: Folder `automation/` sudah ditambahkan ke `.vercelignore` dan `eslint.config.mjs`, serta `.venv/` dan `results/` diabaikan di `.gitignore` agar proyek Next.js dan deploy Vercel tetap ringan.

---

## 3. Sistem Kontrol Excel Worksheet (`test_control.xlsx`)

File `automation/test_control.xlsx` terdiri dari **3 sheet**:

### Sheet 1: `TestExecution`
Menentukan test case mana yang dieksekusi dan menyimpan hasil run terakhir:

| Kolom | Fungsi |
| :--- | :--- |
| `TC_ID` | ID unik test case (`TC01`–`TC04`) |
| `Test_Case_Name` | Harus sama persis dengan nama test case di `blackops_training.robot` |
| `Execute` | Dropdown validasi **`YES`** / **`NO`** untuk mengaktifkan atau melewati tes |
| `Module` | Kategori fitur (`E2E Lifecycle`, `Access Control`, `Authentication`, `Data Audit`) |
| `Priority` | Tingkat prioritas (`Critical`, `High`, `Medium`) |
| `Description` | Penjelasan ringkas skenario tes |
| `Last_Run_Status` | Diperbarui otomatis oleh `run_from_excel.py` (`PASS`, `FAIL`, atau `SKIPPED`) |
| `Last_Run_At` | Timestamp eksekusi terakhir |

Default isi `TestExecution`:
- `TC01` (`YES`): E2E penuh (Home → Personnel → Login → Add → Delete → Data Audit → Logout).
- `TC02` (`NO`): Cek navigasi publik & tombol `Sign in to Edit / Fix` saat belum login.
- `TC03` (`NO`): Negative test login dengan password salah.
- `TC04` (`NO`): Filter/pencarian pada halaman Data Audit dalam mode read-only.

### Sheet 2: `Config`
Pengaturan runtime tanpa perlu mengubah kode:
- `BASE_URL`: default `https://blackops-web-five.vercel.app`
- `BROWSER`: `chrome`, `headlesschrome`, `edge`, atau `headlessedge`
- `TIMEOUT`: default `20s`
- `ADMIN_EMAIL`: `alpha.command@blackops.org`
- `ADMIN_PASSWORD`: **disarankan dikosongkan** dan diisi lewat environment variable `BLACKOPS_ADMIN_PASSWORD` agar kredensial tidak tersimpan di file Excel/Git.

### Sheet 3: `PersonnelData`
Data personel sementara untuk `TC01`:
- `CODE_PREFIX`: `PTEST` (4 digit acak otomatis ditambahkan oleh `ExcelControlLibrary.py`, misalnya `PTEST4821`, agar tidak bentrok dengan data yang sudah ada)
- `FULL_NAME`, `NICKNAME`, `COUNTRY_CODE`, `FACTION_CODE`, `CLASS_CODE`, `DESCRIPTION`

---

## 4. Bedah Skenario E2E (`TC01`) & Teknik Anti-Flaky

Urutan eksekusi `TC01 — E2E Blackops Personnel Lifecycle And Data Audit`:

1. **Masuk Website & Buka Halaman Personnel**
   - `Open Blackops Website` membuka `${BASE_URL}` dengan ukuran window `1440×900` agar seluruh tautan navigasi responsif selalu terlihat (baik mode GUI maupun headless).
   - Menunggu heading `Blackops Tactical Registry` dan memastikan indikator `Verifying encrypted session...` selesai.
   - `Navigate To Personnel Page` mengklik tautan `/personnel` di navbar dan menunggu heading `Personnel Registry`.

2. **Login → Tambah Personnel → Hapus Personnel Tersebut**
   - `Login From Personnel Page` mengklik tombol `Sign in to Edit`, mengisi email & password di `/login`, lalu menunggu tombol `Logout` di header dan tombol `Add Personnel` kembali muncul di `/personnel` (karena parameter `?next=/personnel`).
   - `Add Temporary Personnel`:
     - Membuka modal `Add New Personnel`.
     - **Verifikasi Cascading Disabled → Enabled**: sebelum `Faction` dan `Class` dipilih, automation memverifikasi field turunan (`group_code`, `sub_group_code`, `rank_code`, `gadget_1_code`, `gadget_2_code`) berada dalam kondisi *disabled/greyed out* (`Element Should Be Disabled`).
     - **Searchable Combobox Keyword (`Select Searchable Option`)**: seluruh dropdown form memakai komponen `SearchableSelect` dengan atribut `data-field`, `data-search-input`, dan `data-option-value`. Keyword akan mengklik trigger, mengetik kode untuk memfilter, lalu memilih opsi yang cocok.
     - Setelah `Faction` (`F0001`) dipilih, automation memverifikasi `group_code` dan `rank_code` terbuka (`Element Should Be Enabled`), sedangkan `sub_group_code` tetap terkunci sampai `Group` dipilih. Setelah `Class` (`C001`) dipilih, `gadget_1_code` dan `gadget_2_code` ikut terbuka. (Catatan: khusus Class `C006 Commando`, semua gadget dibuka secara universal.)
     - **Penanganan React Controlled Input**: kolom `Code *` otomatis terisi oleh Next.js (`PYYMMXXXX`), sehingga keyword memakai `CTRL+a` + `BACKSPACE` + `Input Text (clear=False)` lalu memverifikasi nilainya dengan `Textfield Value Should Be`.
     - Mengisi seluruh field dari sheet `PersonnelData`, menekan `Save Personnel`, menunggu modal tertutup, lalu memfilter dengan kotak pencarian berdasarkan kode `PTESTxxxx` untuk memastikan kartu benar-benar muncul.
   - `Delete Temporary Personnel`:
     - Menggunakan **scoped XPath** yang mengikat tombol `Delete Personnel` khusus ke kartu yang memuat `${code}` (tidak akan salah klik kartu lain).
     - Memverifikasi modal `Confirm Deletion` berisi `${code}`, mengklik `Delete Permanently`, lalu memastikan kartu hilang dari DOM.
   - **Safety Net `[Teardown]`**: Keyword `Cleanup Personnel And Close Browser` akan mencoba menghapus `${CREATED_PERSONNEL_CODE}` bila tes gagal di tengah jalan, agar database Supabase tetap bersih dari data uji.

3. **Buka Halaman Data Audit → Logout**
   - `Navigate To Data Audit Page` mengklik tautan `/audit` dan menunggu heading `Data Audit` serta teks `Database Completeness Inspector`.
   - `Logout And Verify Read Only Mode` mengklik `Logout` di header dan memverifikasi tombol `Login` serta status `READ-ONLY` kembali muncul.

---

## 5. Instalasi & Cara Menjalankan

### A. Setup Virtual Environment (Sekali Saja)
Di PowerShell pada root repo `d:\SelfProject\blackops-web`:

```powershell
# Buat venv menggunakan Python yang tersedia
D:\Anaconda\python.exe -m venv automation\.venv

# Instal dependensi Robot Framework, SeleniumLibrary, dan OpenPyXL
automation\.venv\Scripts\python.exe -m pip install -r automation\requirements.txt

# (Opsional) Generate ulang file Excel default bila belum ada atau ingin reset
automation\.venv\Scripts\python.exe automation\generate_excel.py
```

### B. Set Password Admin di Terminal
Gunakan salah satu akun admin yang tersedia (`alpha.command@blackops.org` atau `bravo.command@blackops.org`):

```powershell
$env:BLACKOPS_ADMIN_PASSWORD = "<password-admin-anda>"
```

### C. Jalankan Automation Lewat Excel Controller
```powershell
# Mode Chrome terlihat (cocok untuk demo / pelatihan)
automation\.venv\Scripts\python.exe automation\run_from_excel.py

# Mode Headless (tanpa membuka jendela browser, cocok untuk CI/CD)
automation\.venv\Scripts\python.exe automation\run_from_excel.py --headless

# Override target URL atau browser lewat CLI tanpa mengubah Excel
automation\.venv\Scripts\python.exe automation\run_from_excel.py --headless --browser edge --url http://localhost:3000
```

> **Catatan**: Tutup file `test_control.xlsx` di Microsoft Excel sebelum menjalankan script agar status `Last_Run_Status` dan `Last_Run_At` dapat ditulis balik tanpa `PermissionError`.

### D. Menjalankan `robot` Secara Langsung (Opsional)
Bahkan tanpa `run_from_excel.py`, tiap test case tetap memeriksa kolom `Execute` via `Check Excel Execution Flag`:

```powershell
automation\.venv\Scripts\robot.exe --outputdir automation\results automation\tests\blackops_training.robot
```

### E. Membuka Laporan Hasil Tes
Setelah selesai, buka file HTML hasil eksekusi:
- `automation/results/report.html` — ringkasan PASS / FAIL / SKIP per test case.
- `automation/results/log.html` — detail langkah, argumen keyword, serta screenshot otomatis jika ada step yang gagal.
- `automation/test_control.xlsx` — kolom `Last_Run_Status` dan `Last_Run_At` terupdate otomatis.

---

## 6. Latihan untuk Peserta Pelatihan
1. Ubah `TC02` dan `TC04` menjadi `YES` di `TestExecution`, lalu jalankan ulang `run_from_excel.py` dan amati output `[RUN]` vs `[SKIP]`.
2. Ubah `TC03` menjadi `YES` untuk menguji negative test case (login salah ditolak oleh server).
3. Tambahkan satu test case baru di `blackops_training.robot` (misalnya menguji filter `Arsenal` atau `Factions`), lalu daftarkan `TC05` di sheet `TestExecution` agar bisa dikontrol dari Excel.
4. Coba ubah data `FULL_NAME` dan `NICKNAME` di sheet `PersonnelData`, lalu lihat data tersebut otomatis dipakai saat `TC01` membuat personel baru.
