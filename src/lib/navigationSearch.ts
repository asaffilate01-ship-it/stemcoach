import { canShowNavItem, type NavigationAccessContext } from "./navAccess";

type SearchableItem={to:string;label:string;labelKey?:string;roles?:readonly string[];keywords?:readonly string[]};
type SearchableGroup<T>={label:string;items:T[]};
const normalise=(value:string)=>value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();

/** Local search across the fixed route catalogue only. Authorisation is checked
 * before matching, including for blank queries and direct path searches. */
export function searchNavigationGroups<T extends SearchableItem>(
 groups:readonly SearchableGroup<T>[],query:string,context:NavigationAccessContext,translate:(key:string)=>string,
):SearchableGroup<T>[]{
 const terms=normalise(query.slice(0,120)).split(/\s+/).filter(Boolean);
 const seen=new Set<string>();
 return groups.flatMap(group=>{
   const items=group.items.filter(item=>{
     if(!canShowNavItem(item,context)||seen.has(item.to))return false;
     const haystack=normalise([item.label,item.labelKey?translate(item.labelKey):"",item.to,translate(group.label),...(item.keywords??[])].join(" "));
     if(!terms.every(term=>haystack.includes(term)))return false;
     seen.add(item.to);return true;
   });
   return items.length?[{label:group.label,items}]:[];
 });
}
