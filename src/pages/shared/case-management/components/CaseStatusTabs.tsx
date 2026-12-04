import { Tabs } from "@/components/ui/admin-controls";
import { caseStateLabels, caseStates } from "../models/case-management.model";

export function CaseStatusTabs({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <div className="overflow-x-auto"><Tabs label="Lọc theo trạng thái hồ sơ" value={value} onValueChange={onChange} tabs={[{ value: "ALL", label: "Tất cả", content: <span className="sr-only">Tất cả hồ sơ</span> }, ...caseStates.map((state) => ({ value: state, label: caseStateLabels[state], content: <span className="sr-only">{caseStateLabels[state]}</span> }))]} /></div>;
}
