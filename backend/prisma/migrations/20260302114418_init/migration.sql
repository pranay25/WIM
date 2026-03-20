-- CreateTable
CREATE TABLE "users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "employee_id" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "mobile_number" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "reporting_to" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "users_reporting_to_fkey" FOREIGN KEY ("reporting_to") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "budget_heads" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "budget_head_code" TEXT NOT NULL,
    "budget_head_name" TEXT NOT NULL,
    "financial_year" TEXT NOT NULL,
    "sanctioned_amount" DECIMAL NOT NULL DEFAULT 0,
    "provisional_debit" DECIMAL NOT NULL DEFAULT 0,
    "final_debit" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "store_rate_list" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "material_code" TEXT NOT NULL,
    "material_name" TEXT NOT NULL,
    "material_category" TEXT NOT NULL,
    "unit_of_measurement" TEXT NOT NULL,
    "issue_rate" DECIMAL NOT NULL DEFAULT 0,
    "effective_date" DATETIME NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "current_store_rates" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "material_id" INTEGER NOT NULL,
    "current_rate" DECIMAL NOT NULL DEFAULT 0,
    "effective_from" DATETIME NOT NULL,
    "effective_to" DATETIME,
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "current_store_rates_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "store_rate_list" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "store_inventory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "material_id" INTEGER NOT NULL,
    "material_code" TEXT NOT NULL,
    "unit_of_measurement" TEXT NOT NULL,
    "opening_stock" DECIMAL NOT NULL DEFAULT 0,
    "received_quantity" DECIMAL NOT NULL DEFAULT 0,
    "issued_quantity" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "store_inventory_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "store_rate_list" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "delegation_of_power" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "designation" TEXT NOT NULL,
    "minimum_amount" DECIMAL NOT NULL DEFAULT 0,
    "maximum_amount" DECIMAL NOT NULL DEFAULT 0,
    "financial_year" TEXT NOT NULL,
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "estimates" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estimate_number" TEXT NOT NULL,
    "work_name" TEXT NOT NULL,
    "work_location" TEXT NOT NULL,
    "work_description" TEXT,
    "budget_head_id" INTEGER NOT NULL,
    "estimated_amount" DECIMAL NOT NULL DEFAULT 0,
    "grand_total" DECIMAL NOT NULL DEFAULT 0,
    "work_type" TEXT NOT NULL,
    "sub_division" TEXT NOT NULL,
    "prepared_by" INTEGER NOT NULL,
    "date_of_preparation" DATETIME NOT NULL,
    "sld_enclosed" BOOLEAN NOT NULL DEFAULT false,
    "sld_attachment" TEXT,
    "notes" TEXT,
    "approval_status" TEXT NOT NULL DEFAULT 'Draft',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "estimates_budget_head_id_fkey" FOREIGN KEY ("budget_head_id") REFERENCES "budget_heads" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "estimates_prepared_by_fkey" FOREIGN KEY ("prepared_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "estimate_materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estimate_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "quantity" DECIMAL NOT NULL DEFAULT 0,
    "unit_of_measurement" TEXT NOT NULL,
    "issue_rate" DECIMAL NOT NULL DEFAULT 0,
    "line_total" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "estimate_materials_estimate_id_fkey" FOREIGN KEY ("estimate_id") REFERENCES "estimates" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "estimate_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "store_rate_list" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "estimate_dismantled_materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estimate_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "quantity" DECIMAL NOT NULL DEFAULT 0,
    "unit_of_measurement" TEXT NOT NULL,
    "rate" DECIMAL NOT NULL DEFAULT 0,
    "line_total" DECIMAL NOT NULL DEFAULT 0,
    "material_type" TEXT NOT NULL,
    "rebate_percentage" DECIMAL NOT NULL DEFAULT 0,
    "rebate_amount" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "estimate_dismantled_materials_estimate_id_fkey" FOREIGN KEY ("estimate_id") REFERENCES "estimates" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "estimate_dismantled_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "store_rate_list" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wim_register" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "wim_number" INTEGER NOT NULL,
    "full_wim_number" TEXT NOT NULL,
    "estimate_id" INTEGER NOT NULL,
    "work_name" TEXT NOT NULL,
    "sanctioned_amount" DECIMAL NOT NULL DEFAULT 0,
    "budget_head_id" INTEGER NOT NULL,
    "sub_division_code" TEXT NOT NULL,
    "financial_year" TEXT NOT NULL,
    "wim_serial_number" INTEGER NOT NULL,
    "date_of_sanction" DATETIME NOT NULL,
    "sanctioned_by" INTEGER NOT NULL,
    "wim_status" TEXT NOT NULL DEFAULT 'Active',
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "wim_register_estimate_id_fkey" FOREIGN KEY ("estimate_id") REFERENCES "estimates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "wim_register_budget_head_id_fkey" FOREIGN KEY ("budget_head_id") REFERENCES "budget_heads" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "wim_register_sanctioned_by_fkey" FOREIGN KEY ("sanctioned_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "approval_remarks" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estimate_id" INTEGER NOT NULL,
    "approving_authority" INTEGER NOT NULL,
    "designation" TEXT NOT NULL,
    "action_date" DATETIME NOT NULL,
    "action_taken" TEXT NOT NULL,
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "approval_remarks_estimate_id_fkey" FOREIGN KEY ("estimate_id") REFERENCES "estimates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "approval_remarks_approving_authority_fkey" FOREIGN KEY ("approving_authority") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "material_indents" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "indent_number" TEXT NOT NULL,
    "wim_id" INTEGER NOT NULL,
    "indent_date" DATETIME NOT NULL,
    "requested_by" INTEGER NOT NULL,
    "sub_division" TEXT NOT NULL,
    "purpose" TEXT,
    "indent_status" TEXT NOT NULL DEFAULT 'Draft',
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "material_indents_wim_id_fkey" FOREIGN KEY ("wim_id") REFERENCES "wim_register" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "material_indents_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "store_receive_notes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "srn_number" TEXT NOT NULL,
    "receive_date" DATETIME NOT NULL,
    "supplier_name" TEXT NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "invoice_date" DATETIME NOT NULL,
    "received_by" INTEGER NOT NULL,
    "total_amount" DECIMAL NOT NULL DEFAULT 0,
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "store_receive_notes_received_by_fkey" FOREIGN KEY ("received_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "srn_materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "srn_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "received_quantity" DECIMAL NOT NULL DEFAULT 0,
    "unit_of_measurement" TEXT NOT NULL,
    "rate" DECIMAL NOT NULL DEFAULT 0,
    "line_total" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "srn_materials_srn_id_fkey" FOREIGN KEY ("srn_id") REFERENCES "store_receive_notes" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "srn_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "store_rate_list" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "store_issue_notes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sin_number" TEXT NOT NULL,
    "indent_id" INTEGER,
    "wim_id" INTEGER NOT NULL,
    "issue_date" DATETIME NOT NULL,
    "issued_by" INTEGER NOT NULL,
    "issued_to" INTEGER NOT NULL,
    "total_issue_amount" DECIMAL NOT NULL DEFAULT 0,
    "budget_debit_status" TEXT NOT NULL DEFAULT 'Pending',
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "store_issue_notes_indent_id_fkey" FOREIGN KEY ("indent_id") REFERENCES "material_indents" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "store_issue_notes_wim_id_fkey" FOREIGN KEY ("wim_id") REFERENCES "wim_register" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "store_issue_notes_issued_by_fkey" FOREIGN KEY ("issued_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "store_issue_notes_issued_to_fkey" FOREIGN KEY ("issued_to") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "sin_materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sin_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "issued_quantity" DECIMAL NOT NULL DEFAULT 0,
    "unit_of_measurement" TEXT NOT NULL,
    "rate_at_issue" DECIMAL NOT NULL DEFAULT 0,
    "amount" DECIMAL NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sin_materials_sin_id_fkey" FOREIGN KEY ("sin_id") REFERENCES "store_issue_notes" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sin_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "store_rate_list" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "atd_register" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "atd_number" TEXT NOT NULL,
    "atd_date" DATETIME NOT NULL,
    "srn_id" INTEGER NOT NULL,
    "supplier_name" TEXT NOT NULL,
    "atd_amount" DECIMAL NOT NULL DEFAULT 0,
    "head_office_ao_reference" TEXT,
    "circle_ao_id" INTEGER NOT NULL,
    "atd_status" TEXT NOT NULL DEFAULT 'Pending',
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "atd_register_srn_id_fkey" FOREIGN KEY ("srn_id") REFERENCES "store_receive_notes" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "atd_register_circle_ao_id_fkey" FOREIGN KEY ("circle_ao_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "asset_register" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "asset_number" TEXT NOT NULL,
    "atd_id" INTEGER NOT NULL,
    "srn_id" INTEGER,
    "asset_name" TEXT NOT NULL,
    "asset_value" DECIMAL NOT NULL DEFAULT 0,
    "date_of_capitalization" DATETIME NOT NULL,
    "budget_head_id" INTEGER NOT NULL,
    "asset_status" TEXT NOT NULL DEFAULT 'Active',
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "asset_register_atd_id_fkey" FOREIGN KEY ("atd_id") REFERENCES "atd_register" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "asset_register_budget_head_id_fkey" FOREIGN KEY ("budget_head_id") REFERENCES "budget_heads" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "estimate_calculator" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estimate_reference_name" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "prepared_by" INTEGER NOT NULL,
    "a_new_material_cost" DECIMAL NOT NULL DEFAULT 0,
    "b_labour_cost" DECIMAL NOT NULL DEFAULT 0,
    "c_civil_work" DECIMAL NOT NULL DEFAULT 0,
    "dismantled_material_total" DECIMAL NOT NULL DEFAULT 0,
    "i_dismantled_cost" DECIMAL NOT NULL DEFAULT 0,
    "d_total_cost" DECIMAL NOT NULL DEFAULT 0,
    "f_overhead_charges" DECIMAL NOT NULL DEFAULT 0,
    "g_total_estimate_cost" DECIMAL NOT NULL DEFAULT 0,
    "transformer_rebate" DECIMAL NOT NULL DEFAULT 0,
    "line_material_rebate" DECIMAL NOT NULL DEFAULT 0,
    "total_rebate_to_consumer" DECIMAL NOT NULL DEFAULT 0,
    "net_estimate_cost" DECIMAL NOT NULL DEFAULT 0,
    "remarks" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "estimate_calculator_prepared_by_fkey" FOREIGN KEY ("prepared_by") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_employee_id_key" ON "users"("employee_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "budget_heads_budget_head_code_key" ON "budget_heads"("budget_head_code");

-- CreateIndex
CREATE UNIQUE INDEX "store_rate_list_material_code_key" ON "store_rate_list"("material_code");

-- CreateIndex
CREATE UNIQUE INDEX "store_inventory_material_id_key" ON "store_inventory"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "estimates_estimate_number_key" ON "estimates"("estimate_number");

-- CreateIndex
CREATE UNIQUE INDEX "wim_register_full_wim_number_key" ON "wim_register"("full_wim_number");

-- CreateIndex
CREATE UNIQUE INDEX "material_indents_indent_number_key" ON "material_indents"("indent_number");

-- CreateIndex
CREATE UNIQUE INDEX "store_receive_notes_srn_number_key" ON "store_receive_notes"("srn_number");

-- CreateIndex
CREATE UNIQUE INDEX "store_issue_notes_sin_number_key" ON "store_issue_notes"("sin_number");

-- CreateIndex
CREATE UNIQUE INDEX "atd_register_atd_number_key" ON "atd_register"("atd_number");

-- CreateIndex
CREATE UNIQUE INDEX "asset_register_asset_number_key" ON "asset_register"("asset_number");
