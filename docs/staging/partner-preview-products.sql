-- Extend reviewed course discovery only. Does not provision seats or payment grants.
alter table public.education_partner_bindings
 drop constraint education_partner_bindings_source_product_check,
 add constraint education_partner_bindings_source_product_check
 check (source_product in ('ilmvero','unipathways','skillfinch','traindirekt'));
