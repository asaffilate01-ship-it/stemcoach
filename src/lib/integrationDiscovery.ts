import { EDUCATION_SOURCES,educationEntryPath,type EducationSource } from "./partnerLearning";

export const DISCOVERY_ORIGINS=["https://stemcoach.app","https://stemcoach.lovable.app"] as const;
export type DiscoveryOrigin=typeof DISCOVERY_ORIGINS[number];
export function buildDiscoveryManifest(origin:unknown,source:unknown){
  if(!DISCOVERY_ORIGINS.some(item=>item===origin)||!EDUCATION_SOURCES.some(item=>item.id===source))return null;
  const safeOrigin=origin as DiscoveryOrigin;
  const safeSource=source as EducationSource;
  return {
    schema:"stemcoach.public-discovery.v1",
    origin:safeOrigin,
    source:safeSource,
    launchUrl:safeOrigin+educationEntryPath(safeSource),
    access:"separate-authentication-required",
    authorization:false,
    sponsorship:false,
    personalDataTransfer:false,
  } as const;
}
