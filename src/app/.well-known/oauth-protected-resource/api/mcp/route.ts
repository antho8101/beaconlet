import { GET as readMetadata, OPTIONS as cors } from "../../route";

export const OPTIONS = cors;
export const GET = readMetadata;
