export type CarpoolTimes = Partial<Pick<CreateCarpoolData, "startTime" | "endTime" | "notes">>;
export type FormChild = UserFormData["children"][number] & { id?: string };
