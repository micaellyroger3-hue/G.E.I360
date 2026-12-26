import fs from 'node:fs';
import assert from 'node:assert/strict';



const html = fs.readFileSync('index.html', 'utf8');
const modules = fs.readFileSync('modules.js', 'utf8');
const inventoryPurchases = fs.readFileSync('inventory-purchases.js', 'utf8');
const profiles = fs.readFileSync('business-profiles.js', 'utf8');
const sectorCatalog = fs.readFileSync('sector-smart-stock.js', 'utf8');
const sectorWorkflows = fs.readFileSync('sector-workflows.js', 'utf8');
const hr = fs.readFileSync('hr.js', 'utf8');
const hrTime = fs.readFileSync('hr-time.js', 'utf8');
const hrTimeCompliance = fs.readFileSync('hr-time-compliance.js', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
const worker = fs.readFileSync('sw.js', 'utf8');
const offlineManager = fs.readFileSync('offline-manager.js', 'utf8');
const quickstart = fs.readFileSync('microbusiness-quickstart.js', 'utf8');
const soloPdvQuickCheckout = fs.readFileSync('solo-pdv-quick-checkout.js', 'utf8');
const inviteFunction = fs.readFileSync('supabase/functions/invite-company-member/index.ts', 'utf8');
const functionConfig = fs.readFileSync('supabase/config.toml', 'utf8');
assert.ok(modules.includes('geiDreGroupLabel') && modules.includes('missingCostRows'), 'DRE must show readable categories and missing historical costs');
assert.ok(modules.includes('manualDeductions') && modules.includes('prevNetRevenue') && modules.includes('syncDreGroups'), 'DRE must reconcile deductions and previous-period revenue');
assert.ok(modules.includes('is_active=eq.true') && modules.includes("company_id=eq.'+cid"), 'DRE queries and updates must remain company-scoped');


new Function(modules);
new Function(inventoryPurchases);
new Function(profiles);
new Function(sectorCatalog);
new Function(sectorWorkflows);
new Function(hr);
new Function(hrTime);
new Function(hrTimeCompliance);
new Function(offlineManager);
new Function(quickstart);
new Function(soloPdvQuickCheckout);
const inlineScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1]).filter(source => source.trim());
assert.ok(inlineScripts.length > 0, 'index.html must contain application scripts');
inlineScripts.forEach(source => new Function(source));

for (const feature of [
  'erpRenderDashboard','erpRenderStock','erpRenderSales','erpRenderPurchases',
  'erpRenderReports','erpUploadDocument','create_sale_cart','receive_purchase_cart','Inteligência de gestão','overdueTotal'
]) assert.ok(modules.includes(feature) || html.includes(feature), 'Missing feature: ' + feature);
assert.ok(modules.includes('company_bank_accounts') && modules.includes('bankAccountForm') && modules.includes('Dados bancários salvos com segurança'), 'Protected bank account registry missing');
const bankMigration = fs.readFileSync('supabase/migrations/20261201221612_company_bank_accounts.sql', 'utf8');
assert.ok(bankMigration.toLowerCase().includes('enable row level security') && bankMigration.toLowerCase().includes("array['owner','admin']") && bankMigration.includes('company_bank_accounts_one_primary_idx'), 'Bank account migration must enforce company-scoped owner/admin access and a single primary account');
const bankLedgerMigration = fs.readFileSync('supabase/migrations/20261201221848_link_bank_accounts_cash_ledger.sql', 'utf8');
assert.ok(bankLedgerMigration.includes('company_bank_accounts_cash_account_company_fk') && modules.includes('cash_account_id:String(f.get'), 'Bank accounts must link to the matching company cash ledger account');
assert.ok(modules.includes('erpSaleLocalDate') && modules.includes('erpSaleMonthKey') && modules.includes('erpEffectiveDueDate'), 'Brazilian local date handling missing');
assert.ok(html.includes('PDV Premium — layout de operação em duas áreas') && html.includes('#saleForm #saleCart'), 'Premium two-area PDV layout missing');
assert.ok(modules.includes("'G.E.I360','Comprovante de venda #'+sale.sale_number"), 'Generic sales receipt must use the G.E.I360 brand');
assert.ok(modules.includes('erpBrazilDateFromDate') && modules.includes("timeZone:'America/Sao_Paulo'"), 'Explicit Brazil timezone handling missing');
assert.ok(modules.includes('erpEffectiveDueDate(r)<erpToday()') && modules.includes('erpEffectiveDueDate(e)<today'), 'Overdue indicators must use Brazil local due dates');
assert.ok(!/due_date<now\.toISOString\(\)\.slice\(0,10\)/.test(modules), 'UTC date comparisons must not be used for overdue calculations');
assert.ok(modules.includes('A receber') && modules.includes('A pagar') && modules.includes('Vencido'), 'Expanded financial report missing');
assert.ok(modules.includes('pageSize=500') && modules.includes('offset=\'+offset') && modules.includes('created_at.desc,id.desc'), 'Company data pagination missing');

for (const page of [
  'home','company','employees','products','stock','suppliers','customers',
  'sales','purchases','finance','documents','reports'
]) assert.ok(html.includes('data-page="' + page + '"'), 'Missing navigation page: ' + page);

assert.equal(manifest.display, 'standalone', 'PWA must be installable in standalone mode');
assert.equal(manifest.start_url, './index.html', 'PWA start URL must point to the app');
assert.ok(html.includes('rel="manifest"'), 'Manifest link missing');
assert.ok(html.includes("navigator.serviceWorker.register('./sw.js')"), 'Service worker registration missing');
const version = html.match(/modules\.js\?v=([^"']+)/)?.[1];
assert.ok(version, 'Versioned modules.js asset missing');
assert.ok(worker.includes('./modules.js?v=' + version), 'Service worker must cache the current modules.js version');
const sectorCatalogVersion = html.match(/sector-smart-stock\.js\?v=([^"']+)/)?.[1];
assert.ok(sectorCatalogVersion && worker.includes('./sector-smart-stock.js?v=' + sectorCatalogVersion), 'Sector smart stock catalog must be versioned and cached by the PWA');
assert.ok(sectorCatalog.includes('async function ensureCategories') && sectorCatalog.includes('company_id:companyId') && sectorCatalog.includes('existing.has(name.toLocaleLowerCase'), 'Sector categories must be company-scoped and idempotent');
assert.ok(sectorCatalog.includes('Catálogo de sugestões do meu ramo') && sectorCatalog.includes('erpCategories=await erpLoad'), 'Product suggestions must load after sector categories without creating products automatically');
assert.ok(sectorCatalog.includes('stock_quantity') === false, 'Sector suggestions must not set stock quantities');
assert.ok(sectorWorkflows.includes('grocery:') && sectorWorkflows.includes('retail:') && sectorWorkflows.includes('geiFlowBranch'), 'Sector operations must include grocery/retail flows and a branch selector');
assert.ok(sectorWorkflows.includes('const branchRecords=records.filter') && sectorWorkflows.includes('forceType:branchSelect.value'), 'Sector operation history must be filtered by selected branch and selector must switch flows');
const pdvCssVersion = html.match(/pdv-mobile\.css\?v=([^"']+)/)?.[1];
assert.ok(pdvCssVersion && worker.includes('./pdv-mobile.css?v=' + pdvCssVersion), 'Hybrid PDV stylesheet must be versioned and cached by the PWA');
assert.ok(worker.includes('if (url.origin !== self.location.origin) return'), 'Service worker must not intercept external APIs');
assert.ok(html.includes('refreshSessionToken') && html.includes('refreshPromise'), 'Automatic session refresh missing');
assert.ok(html.includes('/auth/v1/recover') && html.includes('handleRecoveryLink'), 'Password recovery flow missing');
assert.ok(html.includes('window.startNewCompany') && html.includes('id=\"addCompany\"'), 'Multi-company creation and selection missing');
assert.ok(html.includes("const canManageCompanies=['owner','admin'].includes(companyRole)") && html.includes("Somente o proprietário ou administrador pode adicionar outra empresa."), 'Company creation UI must restrict additional companies to owner/admin');
const companyCreationGuard = fs.readFileSync('supabase/migrations/20261116125032_guard_company_creation_by_role.sql', 'utf8');
assert.ok(companyCreationGuard.includes('pg_advisory_xact_lock') && companyCreationGuard.includes("role IN ('owner', 'admin')"), 'Company creation RPC must serialize attempts and require owner/admin for existing members');
assert.ok(companyCreationGuard.includes('DROP POLICY IF EXISTS users_can_create_companies') && companyCreationGuard.includes('REVOKE INSERT ON TABLE public.companies FROM authenticated'), 'Direct company INSERT bypass must be removed');
assert.ok(html.includes("api('/rest/v1/rpc/create_company'") && html.includes('p_name:name,p_tax_id:tax_id'), 'Company creation must use the authenticated create_company RPC');
assert.ok(html.includes('handle_new_company_owner') && !html.includes("api('/rest/v1/company_members',{method:'POST'"), 'Company creation must rely on the database owner trigger without duplicate membership insertion');
assert.ok(modules.includes('payload={},oldRow'), 'Updates must not resend company_id or created_by');
assert.ok(html.includes('id="offlineMode"') && html.includes('MODO OFFLINE'), 'Offline launch screen missing');
assert.ok(html.includes("window.addEventListener('offline',showOfflineMode)"), 'Offline event handling missing');
assert.ok(html.includes("window.addEventListener('online'"), 'Online recovery handling missing');
assert.ok(html.includes("if(!navigator.onLine){") && html.includes("verb==='GET'&&auth&&isOfflineCacheable(path)") && html.includes('Modo offline somente para consulta'), 'Offline data access guard missing');
assert.ok(html.includes('beforeinstallprompt'), 'Install prompt handling missing');
assert.ok(/gei360-shell-v[0-9]+/.test(worker), 'Offline shell cache version missing');
assert.ok(html.includes('session=JSON.parse(raw)') && html.includes('session=saved;') && html.includes('setOfflineNotice(true)'), 'Offline session preservation missing');
assert.ok(worker.includes('offline-manager.js?v=20261220-01') && worker.includes('gei360-shell-v88'), 'Offline manager must be included in the current PWA shell');
assert.ok(html.includes("shell.classList.toggle('offline-active',!!show)") && html.includes("workspace.classList.toggle('hidden',!show)") && html.includes("view.classList.toggle('hidden',!!show)"), 'Offline mode must render an isolated workspace instead of the online module navigation');
assert.ok(html.includes("hideOfflineMode();setOfflineNotice(true);if(window.GEI360Offline?.render)window.GEI360Offline.render();return;") && !html.includes("hideOfflineMode();setOfflineNotice(true);await render();if(window.GEI360Offline?.render)"), 'Offline session restoration must not call the online dashboard/module permission gate');
assert.ok(html.includes("offlineOpenWorkspace") && html.includes("setOfflineNotice(true);if(window.GEI360Offline?.render)window.GEI360Offline.render();host.scrollIntoView"), 'Offline workspace action must open the offline workspace without toggling back to blocked navigation');
assert.ok(html.includes('.shell.offline-active .side{display:none!important}') && html.includes('.shell.offline-active #view{display:none!important}') && html.includes('.shell.offline-active #offlineWorkspace{display:block!important;'), 'Offline shell must hide online navigation and display the local workspace');
assert.ok(worker.includes('gei360-shell-v88'), 'Offline workspace fix must invalidate the previous PWA shell cache');
assert.ok(offlineManager.includes('create_sale_cart_checkout') && offlineManager.includes('checkout_key') && offlineManager.includes("status='needs_review'"), 'Offline sales must use the idempotent checkout and review state');
assert.ok(inventoryPurchases.includes('order.versions.push') && inventoryPurchases.includes('Histórico de versões'), 'Supplier order edits must preserve version history');
assert.ok(inventoryPurchases.includes('inventoryHistory') && inventoryPurchases.includes("write('inventory-history'"), 'Mobile inventory must preserve local count history');
assert.ok(inventoryPurchases.includes('supplier-price-history') && inventoryPurchases.includes('supplierTools'), 'Supplier price history and tools must be available');
assert.ok(inventoryPurchases.includes('geiReceiveCameraStart') && inventoryPurchases.includes("erpStartOperationalCamera('geiReceiveVideo'"), 'Purchase receiving must support the managed camera scanner');
assert.ok(inventoryPurchases.includes("write('receiving-checks',history)") && inventoryPurchases.includes('O estoque oficial continua inalterado'), 'Receiving checks must remain local and not post stock automatically');
assert.ok(modules.includes('const accepted=await onCode(value)'), 'Barcode validation must finish before a scan is confirmed');
assert.ok(offlineManager.includes("offline-sales:") && offlineManager.includes('company.user_id') && modules.includes("String(session?.user?.id||'unknown')+':'+companyId"), 'Offline sales cache must be isolated by user and company');
assert.ok(html.includes('24*60*60*1000') && html.includes('clearOfflineResponses'), 'Offline read cache must expire and clear on logout');
assert.ok(html.includes('microbusiness-quickstart.js?v=20261220-01') && html.includes('microbusiness-quickstart.css?v=20261220-01') && worker.includes('./microbusiness-quickstart.js?v=20261220-01') && worker.includes('./microbusiness-quickstart.css?v=20261220-01'), 'Microbusiness quick-start assets must be loaded and cached');
assert.ok(quickstart.includes('Começar a operar — guia rápido') && quickstart.includes("['owner','admin','manager']") && quickstart.includes("setPage('products')"), 'Quick-start guide must be limited to managers and provide the product shortcut');
assert.ok(html.includes('solo-pdv-quick-checkout.js?v=20261220-01') && html.includes('solo-pdv-quick-checkout.css?v=20261220-01') && worker.includes('./solo-pdv-quick-checkout.js?v=20261220-01') && worker.includes('./solo-pdv-quick-checkout.css?v=20261220-01'), 'Solo PDV assets must be loaded and cached');
assert.ok(soloPdvQuickCheckout.includes('gei-solo-sale-options') && soloPdvQuickCheckout.includes('dataset.label') && soloPdvQuickCheckout.includes('__geiSoloCartObserver'), 'Solo PDV must simplify optional fields and label the mobile cart without leaking observers');
assert.ok(!/service_role|sb_secret_/i.test(html + modules), 'Private Supabase key found in browser code');

for (const file of [
  '202611070001_employees.sql','202611080001_erp_modules.sql',
  '202611080002_finance_links.sql','202611080003_protect_linked_finance.sql',
  '202611090001_integrity_hardening.sql','202611100001_product_categories.sql',
  '202611100002_company_business_profiles.sql','202611100003_product_barcode_integrity.sql',
  '202611110001_employee_integrity.sql','20261116000938_sector_operations_records.sql','20261116001106_legacy_empresas_lockdown.sql','20261116001449_revoke_unused_legacy_rpcs.sql','20261116083715_brazil_local_business_dates.sql','20261116085000_gei_records_role_guard.sql','20261116121000_least_privilege_cleanup.sql','20261116122000_business_activity_detail.sql','20261116123000_business_activity_detail_permissions.sql','20261116121000_least_privilege_cleanup.sql','20261116125032_guard_company_creation_by_role.sql'
]) assert.ok(fs.existsSync('supabase/migrations/' + file), 'Missing migration: ' + file);

const brazilDatesSql = fs.readFileSync('supabase/migrations/20261116083715_brazil_local_business_dates.sql', 'utf8');
assert.ok(brazilDatesSql.includes("America/Sao_Paulo") && brazilDatesSql.includes('create_sale_financial_entry') && brazilDatesSql.includes('create_purchase_financial_entry'), 'Brazil local date migration must cover sales and purchase finance triggers');

const legacyRpcRevokes = fs.readFileSync('supabase/migrations/20261116001449_revoke_unused_legacy_rpcs.sql', 'utf8');
assert.ok(legacyRpcRevokes.includes('public.create_sale') && legacyRpcRevokes.includes('public.receive_purchase') && legacyRpcRevokes.includes('public.get_my_companies') && legacyRpcRevokes.includes('revoke execute'), 'Unused legacy RPC grants must be revoked');

const legacyLockdown = fs.readFileSync('supabase/migrations/20261116001106_legacy_empresas_lockdown.sql', 'utf8');
assert.ok(legacyLockdown.includes('revoke all privileges') && legacyLockdown.includes('using (false)'), 'Legacy empresas table lockdown missing');

const sectorOpsMigration = fs.readFileSync('supabase/migrations/20261116000938_sector_operations_records.sql', 'utf8');
assert.ok(sectorOpsMigration.includes("'sector_ops'") && sectorOpsMigration.includes('gei_records_module_code_check'), 'Sector operations module code migration missing');
const sectorRoleGuard = fs.readFileSync('supabase/migrations/20261116085000_gei_records_role_guard.sql', 'utf8');
const leastPrivilege = fs.readFileSync('supabase/migrations/20261116121000_least_privilege_cleanup.sql', 'utf8').toLowerCase();
assert.ok(leastPrivilege.includes('revoke all privileges on table public.gei_module_catalog') && leastPrivilege.includes('grant select on table public.gei_module_catalog'), 'Module catalog must be read-only to authenticated clients');
assert.ok(leastPrivilege.includes('revoke delete on table public.companies') && leastPrivilege.includes('revoke delete on table public.company_members'), 'Unused company and membership delete grants must be revoked');
assert.ok(leastPrivilege.includes('revoke insert, delete on table public.profiles'), 'Client profile creation/deletion grants must be revoked');
const sectorRoleGuardNormalized = sectorRoleGuard.toLowerCase();
assert.ok(sectorRoleGuardNormalized.includes("array['owner','admin','manager','employee']") && sectorRoleGuardNormalized.includes('revoke update on table public.gei_records'), 'Sector records must exclude viewers from writes and remain append-only');

const coreSql = fs.readFileSync('supabase/migrations/202611080001_erp_modules.sql', 'utf8');
assert.ok(coreSql.includes('enable row level security'), 'RLS setup missing from core migration');
assert.ok(coreSql.includes("values ('company-documents', 'company-documents', false"), 'Private document bucket configuration missing');
assert.ok(coreSql.includes('create_sale_cart') && coreSql.includes('receive_purchase_cart'), 'Transactional sales/purchase RPCs missing');
const hardeningSql = fs.readFileSync('supabase/migrations/202611090001_integrity_hardening.sql', 'utf8');
assert.ok(hardeningSql.includes('quantity >= 0'), 'Zero-stock adjustment support missing');
assert.ok(hardeningSql.includes('revoke insert, update on table public.products'), 'Direct stock quantity insert/update protection missing');
assert.ok(hardeningSql.includes('grant insert (') && !/grant insert\s*\([^)]*stock_quantity/s.test(hardeningSql), 'Product stock must not be set directly on insert');
assert.ok(hardeningSql.includes('revoke insert, update on table public.financial_entries'), 'Financial source link protection missing');

assert.ok(fs.existsSync('docs/AI_ASSISTANT_ARCHITECTURE.md'), 'AI assistant security architecture missing');
assert.ok(fs.existsSync('docs/FISCAL_INTEGRATION_PLAN.md'), 'Fiscal integration plan missing');
assert.ok(fs.existsSync('docs/CLIENT_READINESS.md'), 'Client readiness checklist missing');
assert.ok(fs.existsSync('supabase/diagnostics/health_check.sql'), 'Supabase diagnostics missing');
assert.ok(fs.existsSync('supabase/diagnostics/FINALIZATION_PRECHECK.sql'), 'Consolidated finalization precheck missing');
const finalPrecheck = fs.readFileSync('supabase/diagnostics/FINALIZATION_PRECHECK.sql', 'utf8');
assert.ok(finalPrecheck.includes('from pg_policies') && finalPrecheck.includes('information_schema.table_privileges') && finalPrecheck.includes('pg_get_functiondef'), 'Finalization precheck must inspect RLS, grants and function definitions');
assert.ok(fs.existsSync('supabase/migrations/202611120001_api_privilege_hardening.sql'), 'Consolidated API privilege hardening migration missing');
assert.ok(fs.existsSync('supabase/INSTALL_GEI360_ALL.sql'), 'Supabase migration safety notice missing');
const installer = fs.readFileSync('supabase/INSTALL_GEI360_ALL.sql', 'utf8');
assert.ok(installer.includes('INSTALLER_DISABLED_SCHEMA_DRIFT') && installer.includes('NÃO EXECUTE COMO INSTALADOR'), 'Legacy installer must be disabled when schema drift exists');
assert.ok(installer.includes('api_privilege_hardening'), 'Disabled installer must document the targeted security migration');

const privilegeHardening = fs.readFileSync('supabase/migrations/202611120001_api_privilege_hardening.sql', 'utf8');
assert.ok(privilegeHardening.includes('from anon, public'), 'Anonymous and PUBLIC table grants must be revoked');
assert.ok(privilegeHardening.includes('truncate, references, trigger, maintain'), 'Authenticated structural privileges must be revoked');
assert.ok(privilegeHardening.includes('grant execute on function public.create_sale_cart') && privilegeHardening.includes('grant execute on function public.receive_purchase_cart'), 'Authenticated transactional RPC grants must be preserved');
assert.ok(privilegeHardening.includes('from public, anon, authenticated'), 'Trigger-only functions must not be directly executable by API roles');
assert.ok(modules.includes('não um modelo de IA generativa'), 'Dashboard must disclose deterministic insights, not generative AI');

const profileJs = fs.readFileSync('business-profiles.js', 'utf8');
new Function(profileJs);
assert.ok(html.includes('business-profiles.js?v=20261116-02'), 'Business profile script not loaded');
assert.ok(worker.includes('./business-profiles.js?v=20261116-02'), 'Business profile script missing from offline shell');
assert.ok(html.includes('./hr.js?v=20261119-07') || html.includes('hr.js?v=20261119-07'), 'HR module script not loaded');
assert.ok(html.includes('hr-time.js?v=20261123-01') && html.includes('hr-time-compliance.js?v=20261123-01'), 'HR time and calculation modules must be loaded');
assert.ok(worker.includes('./hr-time.js?v=20261123-01') && worker.includes('./hr-time-compliance.js?v=20261123-01'), 'HR time modules must be cached by the PWA');
assert.ok(modules.includes("['rh','timepayroll']") && modules.includes("timepayroll:'rh'"), 'Monthly HR calculation must be available through the RH module');
assert.ok(hrTime.includes('hr_register_time_punch') && hrTime.includes('12x36'), 'Timekeeping module missing server-side punches or schedules');
assert.ok(hrTimeCompliance.includes('hr_time_rules') && hrTimeCompliance.includes('hr_holidays') && hrTimeCompliance.includes('hr_time_occurrences') && hrTimeCompliance.includes('hr_time_bank_entries') && hrTimeCompliance.includes('hr_time_periods'), 'Monthly time calculation, holidays, occurrences, bank and closing missing');
assert.ok(hrTimeCompliance.includes('missing_exit') && hrTimeCompliance.includes('missing_break_start') && hrTimeCompliance.includes('hrGenerateMissing'), 'Missing punch and absence detection workflow missing');
assert.ok(hrTimeCompliance.includes('bank_credit_multiplier') && hrTimeCompliance.includes('hrExpireBank') && hrTimeCompliance.includes('hrCloseMonth'), 'Bank hour credit, expiry and monthly close workflows missing');
assert.ok(hrTimeCompliance.includes('Cadastrar feriados nacionais fixos') && hrTimeCompliance.includes('overtimeValue'), 'National holiday calendar and overtime calculation missing');
assert.ok(hrTimeCompliance.includes('workNightMinutesH') && hrTimeCompliance.includes('night_reduced_hour') && hrTimeCompliance.includes('night_extension') && hrTimeCompliance.includes('const weeks') && hrTimeCompliance.includes('minsH(late)'), 'Night and weekly overtime calculations missing');
assert.ok(hrTimeCompliance.includes('statutoryWeeklyCapH') && hrTimeCompliance.includes('restComplianceH') && hrTimeCompliance.includes('hr_schedule_exceptions') && hrTimeCompliance.includes('interjornada_short'), 'EC 141 weekly caps, rest-day calendar and inter-shift compliance missing');
assert.ok(hrTimeCompliance.includes('monthly_hour_divisor') && hrTimeCompliance.includes('breakIndemnity') && hrTimeCompliance.includes('overtimeNightValue'), 'Hourly divisor and detailed pay calculations missing');
assert.ok(hrTimeCompliance.includes('hr_schedule_exceptions') && hrTimeCompliance.includes('statutoryWeeklyCapH') && hrTimeCompliance.includes('restComplianceH') && hrTimeCompliance.includes('interjornada_short'), 'EC 141 weekly/rest compliance and schedule exceptions missing');
assert.ok(!hrTimeCompliance.includes('minRest7'), 'Do not impose a fixed rolling seven-day rest rule after the STF interim decision');

assert.ok(html.includes('hr-time-compliance.js?v=20261123-01') && worker.includes('hr-time-compliance.js?v=20261123-01'), 'HR calculation asset must be loaded and cached');
assert.ok(worker.includes('./hr.js?v=20261119-07') && worker.includes('hr-time-compliance.js?v=20261123-01'), 'HR modules missing from offline shell');
assert.ok(hr.includes('employee_compensation') && hr.includes('hr_company_settings') && hr.includes('hr_events'), 'HR data modules missing');
assert.ok(hr.includes('gei_post_hr_monthly_cost') && hr.includes('Lançar custo estimado'), 'HR finance posting flow missing');
assert.ok(hr.includes('FGTS') && hr.includes('INSS patronal') && hr.includes('Provisões'), 'HR cost breakdown missing');
const hrSql = fs.readFileSync('supabase/migrations/20261119130000_hr_management.sql', 'utf8');
assert.ok(hrSql.includes('enable row level security') && hrSql.includes("array['owner','admin']"), 'HR sensitive data must be protected by RLS and owner/admin roles');
assert.ok(hrSql.includes('gei_hr_guard_employee_link') && hrSql.includes('gei_post_hr_monthly_cost'), 'HR database integrity and finance RPC missing');
assert.ok(hrSql.includes('unique(company_id, period)'), 'HR finance posting must be unique per company and period');
assert.ok(hrSql.includes('from public, anon') && hrSql.includes('grant select, insert on public.hr_cost_postings'), 'HR tables must revoke PUBLIC/anon access and keep cost postings append-only');
assert.ok(fs.existsSync('docs/HR_MODULE.md'), 'HR module documentation missing');
const hrTimeCalcSql = fs.readFileSync('supabase/migrations/20261119190000_hr_time_calculation_and_closing.sql', 'utf8');
assert.ok(hrTimeCalcSql.includes('hr_time_rules') && hrTimeCalcSql.includes('hr_holidays') && hrTimeCalcSql.includes('hr_time_occurrences') && hrTimeCalcSql.includes('hr_time_bank_entries') && hrTimeCalcSql.includes('hr_time_periods'), 'HR time calculation schema missing');
assert.ok(hrTimeCalcSql.includes('enable row level security') && hrTimeCalcSql.includes('append-only'), 'HR time calculation tables must use RLS and immutable bank ledger');
assert.ok(hrTimeCalcSql.includes('hr_schedule_exceptions') && hrTimeCalcSql.includes('monthly_hour_divisor') && hrTimeCalcSql.includes('night_extension') && hrTimeCalcSql.includes('hr_guard_closed_time_period'), 'HR compliance migration must protect schedules and closed periods');
const hrPrivilegeSql = fs.readFileSync('supabase/migrations/20261119132000_hr_privilege_tightening.sql', 'utf8');
assert.ok(hrPrivilegeSql.includes('revoke truncate, references, trigger') && hrPrivilegeSql.includes('revoke update, delete on public.hr_cost_postings'), 'HR table privileges must follow least privilege');
const hrIndexesSql = fs.readFileSync('supabase/migrations/20261119133000_hr_fk_indexes.sql', 'utf8');
assert.ok(hrIndexesSql.includes('employee_compensation_employee_id_idx') && hrIndexesSql.includes('hr_events_employee_id_idx') && hrIndexesSql.includes('hr_cost_postings_created_by_idx'), 'HR foreign keys must have supporting indexes');
assert.ok(/gei360-shell-v[0-9]+/.test(worker), 'Offline shell cache version missing');
assert.ok(profileJs.includes("['ifood','iFood']"), 'iFood sales channel option missing');
assert.ok(profileJs.includes('aguardando integração oficial'), 'iFood integration must disclose pending official authorization');
assert.ok(profileJs.includes('geiProfileCompleteness') && profileJs.includes('Cadastro completo') && profileJs.includes('Cadastro incompleto'), 'Business profile completion status missing');
assert.ok(profileJs.includes('business_type') && profileJs.includes('business_activity_detail') && profileJs.includes('sales_channels'), 'Business profile persistence fields missing');
assert.ok(profileJs.includes('Outro ramo (qualquer atividade)'), 'Generic business profile option missing');
assert.ok(profileJs.includes("'Estoque (se aplicável)':'products'"), 'Generic profile must link to the available stock module');
assert.ok(profileJs.includes('Produção e fichas de preparo (registro manual)') && profileJs.includes('Controle manual de validade e perdas'), 'Sector recommendations must match implemented manual workflows');
assert.ok(!/access_token|refresh_token|client_secret|service_role/i.test(profileJs), 'Third-party secrets must not be stored in browser profile code');
const profileSql = fs.readFileSync('supabase/migrations/202611100002_company_business_profiles.sql', 'utf8');
const activityDetailSql = fs.readFileSync('supabase/migrations/20261116122000_business_activity_detail.sql', 'utf8');
assert.ok(activityDetailSql.includes('business_activity_detail') && activityDetailSql.includes('<= 120'), 'Flexible business activity detail schema missing');
const activityPermissionsSql = fs.readFileSync('supabase/migrations/20261116123000_business_activity_detail_permissions.sql', 'utf8').toLowerCase();
assert.ok(activityPermissionsSql.includes('grant insert (business_activity_detail)') && activityPermissionsSql.includes('grant update (business_activity_detail)'), 'Business activity detail column grants missing');
assert.ok(profileSql.includes('enable row level security'), 'Business profile RLS missing');
assert.ok(profileSql.includes('is_company_member(company_id)'), 'Business profile member read policy missing');
assert.ok(profileSql.includes("array['owner','admin']"), 'Business profile owner/admin write guard missing');
assert.ok(profileSql.includes('revoke all on public.company_business_profiles from public, anon'), 'Anonymous access to business profiles must be revoked');
assert.ok(fs.existsSync('docs/IFOOD_INTEGRATION_PLAN.md'), 'Official iFood integration plan missing');


const barcodeModule = fs.readFileSync('modules.js', 'utf8');
assert.ok(barcodeModule.includes("['barcode','Código de barras','text']"), 'Product barcode field missing');
assert.ok(barcodeModule.includes("id=\"scanBarcode\"") && barcodeModule.includes("BarcodeDetector"), 'Camera barcode scanning missing');
assert.ok(barcodeModule.includes("getUserMedia"), 'Camera permission flow missing');
const barcodeSql = fs.readFileSync('supabase/migrations/202611100003_product_barcode_integrity.sql', 'utf8');
assert.ok(barcodeSql.includes('products_company_barcode_uidx'), 'Company-scoped unique barcode index missing');
assert.ok(barcodeSql.includes('gei360_normalize_product_barcode'), 'Barcode normalization trigger missing');
assert.ok(fs.existsSync('supabase/diagnostics/202611100003_barcode_preflight.sql'), 'Barcode preflight diagnostic missing');
assert.ok(fs.existsSync('docs/BARCODE_SETUP.md'), 'Barcode setup guide missing');

const categoryModule = fs.readFileSync('modules.js', 'utf8');
assert.ok(html.includes('data-page="categories"'), 'Categories navigation missing');
assert.ok(categoryModule.includes("categories:{table:'product_categories'"), 'Categories CRUD module missing');
assert.ok(categoryModule.includes("category_id") && categoryModule.includes("product_categories"), 'Product/category relationship missing');
const categorySql = fs.readFileSync('supabase/migrations/202611100001_product_categories.sql', 'utf8');
assert.ok(categorySql.includes('products_company_category_fk'), 'Company-scoped product/category foreign key missing');
assert.ok(categorySql.includes('enable row level security'), 'Product category RLS missing');
assert.ok(categorySql.includes('gei360_categories_member_guard'), 'Restrictive company-membership guard missing');
assert.ok(categorySql.includes('gei360_validate_product_category_company'), 'Cross-company category validation trigger missing');
assert.ok(fs.existsSync('supabase/diagnostics/202611100001_categories_preflight.sql'), 'Category preflight diagnostic missing');
assert.ok(fs.existsSync('docs/CATEGORIES_SETUP.md'), 'Category installation guide missing');


// Auditoria estática dos fluxos transacionais críticos (estoque, vendas, compras e financeiro).
const stockRpc = coreSql.slice(
  coreSql.indexOf('create or replace function public.record_stock_movement'),
  coreSql.indexOf('-- Venda atômica')
);
assert.ok(stockRpc.includes("p_movement_type not in ('in','out','adjustment')"), 'Stock RPC must validate movement type');
assert.ok(stockRpc.includes('p_quantity < 0') && stockRpc.includes("p_movement_type <> 'adjustment' and p_quantity = 0"), 'Stock RPC must validate movement quantity');
assert.ok(stockRpc.includes('for update') && stockRpc.includes('stock_quantity < p_quantity'), 'Stock RPC must lock product and prevent negative stock');
assert.ok(stockRpc.includes('has_company_role(p_company_id'), 'Stock RPC must verify company role');

const saleCartStart = coreSql.indexOf('create or replace function public.create_sale_cart');
const purchaseCartStart = coreSql.indexOf('create or replace function public.receive_purchase_cart');
const saleCartSql = coreSql.slice(saleCartStart, purchaseCartStart);
const purchaseCartSql = coreSql.slice(purchaseCartStart);
for (const [name, sql] of [['sale', saleCartSql], ['purchase', purchaseCartSql]]) {
  assert.ok(sql.includes("jsonb_typeof(p_items) is distinct from 'array'") && sql.includes('jsonb_array_length(p_items) = 0') || sql.includes('jsonb_array_length(p_items)=0'), name + ' cart must reject empty or invalid arrays');
  assert.ok(sql.includes('v_product_id = any(v_seen)'), name + ' cart must reject duplicate products');
  assert.ok(sql.includes('for update'), name + ' cart must lock products during validation');
  assert.ok(sql.includes('has_company_role(p_company_id'), name + ' cart must verify company role');
  assert.ok(/where id\s*=\s*v_product_id and company_id\s*=\s*p_company_id/i.test(sql), name + ' cart must scope products to the active company');
}
assert.ok(saleCartSql.includes('v_product.stock_quantity < v_quantity'), 'Sale cart must prevent selling above available stock');
assert.ok(saleCartSql.includes('v_total < 0'), 'Sale cart must reject discounts above subtotal');
assert.ok(saleCartSql.includes('insert into public.sale_items') && saleCartSql.includes("movement_type, quantity, note, created_by)"), 'Sale cart must persist items and stock movements atomically');
assert.ok(purchaseCartSql.includes('v_unit_cost<0') && purchaseCartSql.includes('v_quantity<=0'), 'Purchase cart must reject invalid quantity and cost');
assert.ok(purchaseCartSql.includes('insert into public.purchase_order_items') && purchaseCartSql.includes("movement_type,quantity,unit_cost,note,created_by"), 'Purchase cart must persist received items and stock movements atomically');

const financeProtection = fs.readFileSync('supabase/migrations/202611080003_protect_linked_finance.sql', 'utf8');
assert.ok(financeProtection.includes("new.status not in ('pending', 'paid')"), 'Linked financial entries must only allow pending or paid states');
assert.ok(financeProtection.includes('new.amount is distinct from old.amount') && financeProtection.includes('new.source_id is distinct from old.source_id'), 'Linked financial source data must remain immutable');
assert.ok(financeProtection.includes('before update or delete on public.financial_entries'), 'Linked financial protection trigger missing');
assert.ok(modules.includes("data-status-toggle") && modules.includes("paid_at:nextStatus==='pending'?null:new Date().toISOString()"), 'Finance status action must update payment timestamp');
assert.ok(modules.includes("await api('/rest/v1/rpc/create_sale_cart'") && modules.includes("await api('/rest/v1/rpc/receive_purchase_cart'"), 'UI must use transactional cart RPCs');


const employeeSecurity = fs.readFileSync('supabase/migrations/202611110001_employee_integrity.sql', 'utf8');
assert.ok(employeeSecurity.includes('gei360_guard_employee_integrity'), 'Employee immutable ownership trigger missing');
assert.ok(employeeSecurity.includes('new.company_id is distinct from old.company_id'), 'Employee company transfer must be blocked');
assert.ok(employeeSecurity.includes('new.created_by is distinct from old.created_by'), 'Employee creator changes must be blocked');
assert.ok(employeeSecurity.includes('as restrictive for all'), 'Employee membership restrictive RLS guard missing');
assert.ok(employeeSecurity.includes('gei360_employees_insert_guard') && employeeSecurity.includes('gei360_employees_update_guard') && employeeSecurity.includes('gei360_employees_delete_guard'), 'Employee role-specific restrictive RLS guards missing');
assert.ok(fs.existsSync('supabase/diagnostics/202611110001_employee_integrity_preflight.sql'), 'Employee security preflight diagnostic missing');
assert.ok(fs.existsSync('docs/EMPLOYEE_SECURITY.md'), 'Employee security installation guide missing');


// Auditoria de isolamento multiempresa: diagnóstico somente leitura e documentação.
const tenantAudit = fs.readFileSync('supabase/diagnostics/202611110002_tenant_isolation_audit.sql', 'utf8');
assert.ok(tenantAudit.includes("('companies'),('company_members'),('profiles'),('empresas')"), 'Tenant audit must inspect company identity tables and legacy empresas');
assert.ok(tenantAudit.includes('pg_get_functiondef(p.oid)'), 'Tenant audit must expose authorization function definitions');
assert.ok(tenantAudit.includes('p.prosecdef') && tenantAudit.includes('p.proconfig'), 'Tenant audit must inspect SECURITY DEFINER and search_path');
assert.ok(tenantAudit.includes('from pg_policies'), 'Tenant audit must inspect RLS policies');
assert.ok(tenantAudit.includes('information_schema.column_privileges'), 'Tenant audit must inspect sensitive column grants');
assert.ok(tenantAudit.includes('pg_constraint') && tenantAudit.includes('pg_indexes'), 'Tenant audit must inspect membership constraints and indexes');
assert.ok(tenantAudit.includes('SQL Editor usa privilégios administrativos'), 'Tenant audit must disclose that SQL Editor does not prove API isolation');
assert.ok(fs.existsSync('docs/TENANT_ISOLATION_AUDIT.md'), 'Tenant isolation audit guide missing');



// Os diagnósticos devem continuar executáveis antes da criação das tabelas opcionais.
const businessProfileCheck = fs.readFileSync('supabase/diagnostics/202611100002_business_profiles_check.sql', 'utf8');
assert.ok(businessProfileCheck.includes("to_regclass('public.company_business_profiles')"), 'Business profile preflight must detect a missing table');
assert.ok(businessProfileCheck.includes('if to_regclass') && businessProfileCheck.includes('return;'), 'Business profile preflight must safely skip absent tables');
const employeePreflight = fs.readFileSync('supabase/diagnostics/202611110001_employee_integrity_preflight.sql', 'utf8');
assert.ok(employeePreflight.includes("to_regclass('public.employees')") && employeePreflight.includes('return;'), 'Employee preflight must safely handle a missing table');
const barcodePreflight = fs.readFileSync('supabase/diagnostics/202611100003_barcode_preflight.sql', 'utf8');
assert.ok(barcodePreflight.includes("to_regclass('public.products')") && barcodePreflight.includes('return;'), 'Barcode preflight must safely handle a missing table');
assert.ok(tenantAudit.includes('aclexplode') && tenantAudit.includes('a.grantee=0'), 'Tenant audit must inspect PUBLIC function grants through ACL, not a pseudo-role');
assert.ok(!tenantAudit.includes("has_function_privilege('public'"), 'Tenant audit must not treat PUBLIC as a normal database role');


// Operação contextual por setor usa registros multiempresa com RLS existente.
assert.ok(modules.includes('const GEI_SECTOR_OPS') && modules.includes('erpRenderSectorOperations'), 'Sector-specific operational area missing');
assert.ok(modules.includes("module_code:'sector_ops'") && modules.includes("gei_records?select=id,record_type,payload"), 'Sector operations must persist and read company-scoped records');
assert.ok(modules.includes("readOnly:companyRole==='viewer'"), 'Sector operations must be read-only for non-managers');
assert.ok(html.includes('data-page="sector"'), 'Sector operations navigation missing');
assert.ok(profiles.includes("'Produção e fichas de preparo (registro manual)':'sector'") && profiles.includes("'Controle manual de validade e perdas':'sector'"), 'Implemented sector profile shortcuts must open operational area');
assert.ok(modules.includes('sectorOpsSearch') && modules.includes('sectorOpsExport') && modules.includes('Exportar CSV'), 'Sector history search and CSV export missing');

// Regressões do PDV touchscreen e ciclo da venda.
for (const feature of [
  'pdv-product-grid','pdv-product-tile','saleCategoryFilter','saleProductSearch',
  'data-pdv-product','data-qty-up','data-qty-down','saleCashChangeField',
  'saleChangeValue','create_sale_cart','cash_transactions','data-share-sale',
  'wa.me/?text=','productPhoto','scanBarcode'
]) assert.ok(modules.includes(feature), 'PDV missing feature: ' + feature);
assert.ok(modules.includes('Quantidade máxima disponível no estoque'), 'PDV quantity controls must respect available stock');
assert.ok(modules.includes('O valor recebido em dinheiro precisa cobrir o total da venda'), 'Cash payment must validate amount received before finalizing');
assert.ok(modules.includes('Nenhum caixa aberto') && modules.includes('Abra um caixa em Financeiro'), 'PDV must require an open cash session when cash control is enabled');
assert.ok(modules.includes('estoque baixado e recebimento lançado no caixa e no Financeiro'), 'PDV must confirm stock, cash and finance integration');

console.log('G.E.I360 validation passed: JavaScript, navigation, PWA, intelligence insights, AI/fiscal plans, privacy checks, migrations and transactional RPCs.');


assert.ok(modules.includes('GEI_MODULE_PAGES'), 'Dynamic module page map missing');
assert.ok(modules.includes('geiLoadModuleAccess') && modules.includes('geiRenderModuleNavigation'), 'Dynamic module catalog loading/navigation missing');
assert.ok(modules.includes('geiRenderCompanyModuleSettings') && modules.includes('company_modules'), 'Company module controls missing');
assert.ok(modules.includes('geiPageIsEnabled'), 'Disabled modules must be blocked in navigation routing');
const modulesJsVersion = html.match(/modules\.js\?v=([^"']+)/)?.[1];
assert.ok(modulesJsVersion && worker.includes('./modules.js?v=' + modulesJsVersion) && html.includes('hr-time-compliance.js?v=20261123-01'), 'Dynamic module and HR calculation asset cache versions missing');
assert.ok(html.includes('hr.js?v=20261119-07') && worker.includes('hr.js?v=20261119-07'), 'HR tax settings asset cache version missing');
assert.ok(hr.includes('fap_factor') && hr.includes('anexo_iv_revenue_share') && hr.includes('third_party_confirmed'), 'Verified FAP and mixed Simples tax parameters missing');
assert.ok(hr.includes('hrRateSettings(c)') && hr.includes('anexo_iv_share'), 'Employee-level Anexo IV payroll allocation missing');
assert.ok(hr.includes("regime==='outro'") && hr.includes('thirdPartyApplies'), 'Other tax regimes must confirm RAT/FAP and FPAS/third parties');
const hrEmployeeShareMigration = fs.readFileSync('supabase/migrations/20261119165904_hr_employee_anexo_iv_share.sql', 'utf8');
assert.ok(hrEmployeeShareMigration.includes('anexo_iv_share'), 'Employee-level Anexo IV share migration missing');
assert.ok(hr.includes("apprentice?2:rates.fgts"), 'Apprentice FGTS rate must be 2 percent');
assert.ok(hrTimeCompliance.includes('s.actual=Math.max(0,elapsed-effectiveBreak)') && hrTimeCompliance.includes('confirmedBreak=confirmed?') && !hrTimeCompliance.includes('elapsed-effectiveBreak-(s.breaks.length'), 'Break calculation must separate confirmed rest from suppressed break minutes');
assert.ok(hrTimeCompliance.includes('transitionDailyCap') && hrTimeCompliance.includes('defaultDailyLimit') && hrTimeCompliance.includes('504'), 'Daily limits across EC 141 transition are missing');
assert.ok(hrTimeCompliance.includes('daily_extension_agreement_reference') && hrTimeCompliance.includes('!rules.daily_extension_agreement_reference'), 'The 8h24 transition exception must depend on the correct ACT/CCT reference');
const hrDailyAgreementMigration = fs.readFileSync('supabase/migrations/20261119170819_hr_daily_extension_agreement_reference.sql', 'utf8');
assert.ok(hrDailyAgreementMigration.includes('daily_extension_agreement_reference'), 'Daily extension agreement migration missing');
assert.ok(hrTimeCompliance.includes('liminar do STF') && !hrTimeCompliance.includes('minRest7'), 'Rest validation must not impose a fixed rolling seven-day rule contrary to the STF interim decision');
const hrTaxMigration = fs.readFileSync('supabase/migrations/20261119165027_hr_tax_parameters_fap_and_mixed_annex.sql', 'utf8');
assert.ok(hrTaxMigration.includes('fap_factor') && hrTaxMigration.includes('anexo_iv_revenue_share') && hrTaxMigration.includes('third_party_confirmed'), 'HR tax parameter migration missing');
const hrMixedAnnexMigration = fs.readFileSync('supabase/migrations/20261119165352_hr_allow_mixed_simples_annex.sql', 'utf8');
assert.ok(hrMixedAnnexMigration.includes("'mixed'"), 'Mixed Simples annex database constraint missing');
const hrCompRestMigration = fs.readFileSync('supabase/migrations/20261119165726_hr_link_compensatory_rest_to_workday.sql', 'utf8');
assert.ok(hrCompRestMigration.includes('compensation_for_date') && hrTimeCompliance.includes('x.compensation_for_date===d.day'), 'Compensatory rest must be linked to the exact worked day');
assert.ok(hrTimeCompliance.includes('transitionDailyCap') && hrTimeCompliance.includes('defaultDailyLimit') && hrTimeCompliance.includes('d.planned>0?d.planned:720'), 'Legal daily work limits must account for 12x36 and the 5x2 transition');
const cachedModulesVersion = html.match(/modules\.js\?v=([^"']+)/)?.[1];
assert.ok(cachedModulesVersion && worker.includes('./modules.js?v=' + cachedModulesVersion) && /gei360-shell-v[0-9]+/.test(worker), 'Service worker cache must match dynamic module release');

assert.ok(modules.includes('invite-company-member') && modules.includes('data-employee-invite'), 'Employee invitation UI missing');
assert.ok(inviteFunction.includes('auth.admin.inviteUserByEmail') && inviteFunction.includes('company_members'), 'Secure employee invitation function missing');
assert.ok(inviteFunction.includes('npm:@supabase/server@1.9.2') && inviteFunction.includes('withSupabase') && inviteFunction.includes('userClaims?.id') && inviteFunction.includes('supabaseAdmin'), 'Invitation function must use Supabase server middleware for authenticated admin operations');
assert.ok(functionConfig.includes('[functions.invite-company-member]') && functionConfig.includes('verify_jwt = true') && inviteFunction.includes('auth: "user"'), 'Invitation function must require platform JWT verification and user-auth middleware');
assert.ok(inviteFunction.includes('includes(membership.role)') && inviteFunction.includes('owner') && inviteFunction.includes('admin'), 'Only company owners/admins may invite employees');
assert.ok(!html.includes('SUPABASE_SECRET_KEYS') && !html.includes('SUPABASE_SERVICE_ROLE_KEY'), 'Server-side secrets must never be shipped to the browser');

assert.ok(html.includes("linkType==='invite'") && html.includes("api('/auth/v1/user'") && html.includes('Defina sua senha'), 'Invited employees must set a password before using the app');
assert.ok(inviteFunction.includes('APP_ORIGIN = "https://micaellyroger3-hue.github.io"') && inviteFunction.includes('redirectTo: APP_REDIRECT'), 'Invitation function must restrict browser origin and redirect to the deployed app');


// Database privilege hardening: prevent RLS-bypassing structural grants
// and broad default grants from being inherited by future public objects.
const privilegeMigration = fs.readFileSync('supabase/migrations/20261123090000_revoke_unsafe_default_privileges.sql', 'utf8').toLowerCase().replace(/\s+/g, ' ');
for (const statement of [
  'revoke truncate, references, trigger, maintain on all tables in schema public from anon, authenticated',
  'alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated',
  'alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated',
  'alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated'
]) {
  assert.ok(privilegeMigration.includes(statement), 'Privilege hardening migration is missing: ' + statement);
}


const employeeSelfReadMigration = fs.readFileSync('supabase/migrations/20261123100000_hr_employee_self_read.sql', 'utf8').toLowerCase().replace(/\s+/g, ' ');
assert.ok(employeeSelfReadMigration.includes('drop policy if exists employees_members_select'), 'Legacy broad employee read policy must be replaced');
assert.ok(employeeSelfReadMigration.includes("role = 'employee'") && employeeSelfReadMigration.includes('auth_user_id = (select auth.uid())'), 'Employee role must read only its own linked employee record');
assert.ok(employeeSelfReadMigration.includes("array['owner','admin','manager']"), 'Owner, admin and manager must retain company roster access');

const privateHelpersMigration = fs.readFileSync('supabase/migrations/20261123101000_move_rls_helpers_private.sql', 'utf8').toLowerCase();
assert.ok(privateHelpersMigration.includes('alter function public.has_company_role') && privateHelpersMigration.includes('set schema private'), 'RLS helper must move out of exposed public schema');
assert.ok(privateHelpersMigration.includes('security invoker') && privateHelpersMigration.includes('select private.has_company_role') && privateHelpersMigration.includes('select private.is_company_member'), 'Public helper compatibility functions must be SECURITY INVOKER wrappers');
assert.ok(privateHelpersMigration.includes('revoke execute on functions from public, anon, authenticated'), 'Future private helper functions must not receive default execution grants');


const roleModuleMigration = fs.readFileSync('supabase/migrations/20261123102000_enforce_employee_role_and_module_access.sql', 'utf8').toLowerCase().replace(/\s+/g, ' ');
assert.ok(roleModuleMigration.includes('private.is_company_module_enabled'), 'Module access must be enforced in the database');
assert.ok(roleModuleMigration.includes('as restrictive for all to authenticated'), 'Module switches must be enforced by restrictive RLS policies');
assert.ok(roleModuleMigration.includes("array['owner','admin','manager','viewer']"), 'Employee role must not read company-wide business data');
assert.ok(roleModuleMigration.includes('company_documents_member_read') && roleModuleMigration.includes('gei_module_gate_company_documents'), 'Private document storage must enforce role and module access');
assert.ok(modules.includes("if (companyRole === 'employee')") && modules.includes("if (item.is_core === true) return true"), 'Employee navigation and core-module rules must fail closed');
assert.ok(hrTime.includes("geiPageIsEnabled('timeclock')"), 'Timeclock must enforce the RH module switch');
assert.ok(hrTimeCompliance.includes("geiPageIsEnabled('timepayroll')"), 'Time payroll must enforce the RH module switch');

assert.ok(roleModuleMigration.includes("private.is_company_module_enabled(p_company_id, 'vendas')") && roleModuleMigration.includes("private.is_company_module_enabled(p_company_id, 'compras')"), 'Privileged sales and purchase RPCs must enforce their module switches');
assert.ok(roleModuleMigration.includes("private.is_company_module_enabled(v_employee.company_id, 'rh')") && roleModuleMigration.includes("private.is_company_module_enabled(e.company_id, 'rh')"), 'Timeclock and employee claim RPCs must enforce the RH module switch');
assert.ok(roleModuleMigration.includes("private.is_company_module_enabled(p_company_id, 'estoque')"), 'Stock RPCs must enforce the stock module switch');
assert.ok(modules.includes("if (!geiPageIsEnabled(page))") && modules.includes("return setPage('home')"), 'Page access must fail closed and restore the dashboard after catalog load');

for (const rpc of ['create_sale_cart','receive_purchase_cart','record_stock_movement','hr_register_time_punch','hr_claim_employee_account']) {
  assert.ok(roleModuleMigration.includes('create or replace function public.' + rpc), 'Module migration must preserve and harden RPC: ' + rpc);
}
assert.ok(roleModuleMigration.includes("private.is_company_module_enabled(p_company_id, 'produtos_servicos')"), 'Sales and purchasing RPCs must enforce product module availability');
assert.ok(roleModuleMigration.includes("and e.status = 'active'") && roleModuleMigration.includes("and e.employment_status <> 'inativo'"), 'Employee account claim must reject inactive employee records');

assert.ok(modules.includes("document.addEventListener('visibilitychange'") && modules.includes('getSupportedFormats') && modules.includes("field.dispatchEvent(new Event('input'"), 'Barcode scanner must adapt to supported formats and stop camera when hidden');


const sequenceMigration = fs.readFileSync('supabase/migrations/20261123113000_revoke_public_sequence_privileges.sql', 'utf8').toLowerCase().replace(/\s+/g, ' ');
assert.ok(sequenceMigration.includes('revoke all on sequence') && sequenceMigration.includes('from public, anon, authenticated'), 'Legacy public sequence grants must be revoked');
assert.ok(sequenceMigration.includes('grant usage on sequence') && sequenceMigration.includes('to authenticated'), 'Authenticated inserts must retain only required sequence usage');


const privateRpcMigration = fs.readFileSync('supabase/migrations/20261123123000_move_privileged_rpcs_to_private.sql', 'utf8').toLowerCase().replace(/\s+/g, ' ');
for (const rpc of ['create_company','create_sale_cart','hr_claim_employee_account','hr_register_time_punch','receive_purchase_cart','record_stock_movement']) {
  assert.ok(privateRpcMigration.includes('alter function public.' + rpc), 'Privileged RPC must be moved to private schema: ' + rpc);
  assert.ok(privateRpcMigration.includes('create function public.' + rpc), 'Public RPC wrapper must be recreated: ' + rpc);
  assert.ok(privateRpcMigration.includes('select private.' + rpc), 'Public RPC wrapper must call private implementation: ' + rpc);
}
assert.ok((privateRpcMigration.match(/security invoker/g) || []).length >= 6, 'All public RPC wrappers must be SECURITY INVOKER');

assert.ok(modules.includes("create_sale_cart_checkout"), 'PDV must use the atomic checkout RPC when enabled');
assert.ok(modules.includes('form.dataset.checkoutKey') && modules.includes('crypto.randomUUID()'), 'PDV checkout must reuse an idempotency key after network failures');
assert.ok(/gei360-shell-v[0-9]+/.test(worker) && modulesJsVersion && worker.includes('./modules.js?v=' + modulesJsVersion), 'Atomic checkout assets must invalidate the PWA cache');
const atomicCheckoutSql = fs.readFileSync('supabase/migrations/20261130172915_pdv_atomic_checkout.sql', 'utf8');
assert.ok(atomicCheckoutSql.includes('sales_company_checkout_key_uidx') && atomicCheckoutSql.includes('private.create_sale_cart_checkout'), 'Atomic checkout migration and idempotency index missing');
assert.ok(atomicCheckoutSql.includes('cash_transactions') && atomicCheckoutSql.includes('financial_entries'), 'Atomic checkout must link cash and finance in the database transaction');
assert.ok(atomicCheckoutSql.includes("p_payment_method = 'cash'") && atomicCheckoutSql.includes('p_cash_received < v_total'), 'Atomic checkout must validate cash tender server-side');

const paymentMethodSyncSql = fs.readFileSync('supabase/migrations/20261130173104_pdv_payment_method_sync.sql', 'utf8');
assert.ok(paymentMethodSyncSql.includes('set payment_method = v_payment_label') && paymentMethodSyncSql.includes("status = 'pending'"), 'PDV must persist the selected payment method before cash settlement');

assert.ok(modules.includes('class="pdv-workspace"'), 'Premium PDV workspace class missing');
assert.ok(modules.includes('pdv-add-hint') && modules.includes('pdv-product-meta'), 'Enhanced visual product cards missing');
assert.ok(modules.includes('data-pdv-filter') && modules.includes("pdvFilter==='best'") && modules.includes("pdvFilter==='low'"), 'PDV must expose intelligent best-seller and low-stock quick filters');
assert.ok(modules.includes('pdvTopProductIds') && modules.includes('pdvLowStockIds'), 'PDV quick filters must derive from company sales and stock data');
assert.ok(html.includes('.pdv-workspace') && html.includes('.pdv-add-hint'), 'Premium responsive PDV styles missing');

const bundleSql = fs.readFileSync('supabase/migrations/20261201150400_product_bundles_and_component_stock.sql', 'utf8');
const bundleIndexesSql = fs.readFileSync('supabase/migrations/20261201150500_product_bundle_fk_indexes.sql', 'utf8');
assert.ok(bundleSql.includes('product_bundle_items') && bundleSql.includes('enable row level security'), 'Combo components must use a protected company-scoped table');
assert.ok(bundleSql.includes('add column if not exists is_bundle') && bundleSql.includes('validate_product_bundle_flag'), 'Combo product type must be explicit and guarded');
assert.ok(bundleSql.includes('private.validate_product_bundle_item') && bundleSql.includes('não pode ser usado como componente'), 'Nested combos must be rejected');
assert.ok(bundleSql.includes('sum(quantity)') && bundleSql.includes('stock_movements'), 'Combo checkout must aggregate and deduct component stock');
assert.ok(bundleIndexesSql.includes('product_bundle_items_parent_product_idx') && bundleIndexesSql.includes('product_bundle_items_component_product_idx') && bundleIndexesSql.includes('product_bundle_items_created_by_idx'), 'Combo foreign keys must be indexed');
assert.ok(modules.includes('gei-bundle-manager') && modules.includes('bundleAvailable') && modules.includes('product_bundle_items'), 'Product screen and POS must manage and calculate combo components');
assert.ok(modules.includes("item.quantity+1<=bundleAvailable(product)") && modules.includes("!p.is_bundle&&Number(p.stock_quantity"), 'Cart quantity controls and stock alerts must use physical component stock');
assert.equal(modules.split("if(page==='categories'&&!options.readOnly)").length - 1, 1, 'Category preset panel must not be duplicated');

assert.ok(modules.includes('geiDreAutoRefreshTimer') && modules.includes('Atualização automática a cada 30 segundos'), 'DRE automatic refresh must be enabled');
assert.ok(modules.includes('dreCategory') && modules.includes('payload.category=category.name'), 'Financial entries must require a DRE category and map it to the gerencial classification');
