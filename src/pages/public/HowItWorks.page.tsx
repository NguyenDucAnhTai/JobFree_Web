import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, Check, ClipboardList, CreditCard, QrCode, Search, Star, UserCheck } from "lucide-react";
import Container from "../../components/shared/Container";
import { FinalCTA, PublicHero, SectionHeading } from "../../features/public/components/PublicPrimitives";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { BriefcaseBusiness, CalendarDays, MapPin, ShieldCheck } from "lucide-react";

type FlowMode="employer"|"worker";
const flows:Record<FlowMode,{title:string;intro:string;steps:string[]}>={
  employer:{title:"Từ nhu cầu đến xác nhận ca",intro:"Doanh nghiệp tạo ca, theo dõi người nhận và ghi nhận kết quả theo từng mốc.",steps:["Tạo job","Chọn yêu cầu","Xác nhận thông tin / chuẩn bị thanh toán","Matching","Worker nhận ca","Check-in","Hoàn thành","Xác nhận"]},
  worker:{title:"Từ job feed đến theo dõi kết quả",intro:"Worker xem thông tin trước khi nhận, điểm danh tại ca và theo dõi các mốc sau đó.",steps:["Xem job feed","Xem chi tiết","Nhận ca","Đến địa điểm","QR check-in","Thực hiện công việc","Check-out","Theo dõi kết quả"]},
};
const icons=[ClipboardList,UserCheck,CreditCard,Search,Check,QrCode,Check,Star];

export default function HowItWorksPage(){
  const [mode,setMode]=useState<FlowMode>("employer");
  const tabs=useRef<Array<HTMLButtonElement|null>>([]);
  const onKeyDown=(event:KeyboardEvent<HTMLButtonElement>)=>{
    if(event.key!=="ArrowRight"&&event.key!=="ArrowLeft")return;
    event.preventDefault();const next=mode==="employer"?"worker":"employer";setMode(next);tabs.current[next==="employer"?0:1]?.focus();
  };
  const active=flows[mode];
  return <>
    <PublicPageMeta
      title="Cách JobFree hoạt động"
      description="Xem các bước riêng của Employer và Worker, từ tạo hoặc tìm ca đến xác nhận và theo dõi kết quả."
      canonicalPath="/how-it-works"
    />
    <PublicHero eyebrow="Cách JobFree hoạt động" title={<>Một quy trình.<br/><span className="text-ink-amber">Hai góc nhìn.</span></>} description="Từ lúc tạo ca đến khi xác nhận kết quả, mỗi bên có một luồng riêng và các trạng thái cần theo dõi." primaryLabel="Đăng ký pilot" secondaryLabel="Liên hệ JobFree" secondaryTo="/contact" visual={<ProcessPreview/>}/>
    <section id="content" className="bg-surface-cream py-section-y"><Container><div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-16"><div className="lg:sticky lg:top-28"><SectionHeading eyebrow="Chọn vai trò" title="Xem các bước theo cách của bạn." description="Đổi góc nhìn để xem luồng tương ứng; các bước được trình bày tách biệt, không cần kết nối tài khoản."/>
      <div role="tablist" aria-label="Chọn quy trình JobFree" className="inline-grid w-full max-w-xl grid-cols-2 rounded-2xl border border-ink/10 bg-surface-sand p-1.5">
        {([["employer","Tôi cần tuyển người"],["worker","Tôi muốn nhận việc"]] as const).map(([key,label],i)=><button key={key} ref={node=>{tabs.current[i]=node}} type="button" role="tab" id={`flow-tab-${key}`} aria-selected={mode===key} aria-controls="flow-panel" tabIndex={mode===key?0:-1} onClick={()=>setMode(key)} onKeyDown={onKeyDown} className={`min-h-12 rounded-xl px-3 py-3 text-body-xs font-black transition-colors sm:text-body-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${mode===key?"bg-ink text-brand-yellow":"text-ink-soft hover:bg-white"}`}>{label}</button>)}
      </div>
      </div><div id="flow-panel" role="tabpanel" aria-labelledby={`flow-tab-${mode}`} tabIndex={0} className="rounded-card border border-ink/10 bg-white p-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink sm:p-8">
        <p className="text-body-xs font-black uppercase tracking-[0.12em] text-ink-amber">{mode === "employer" ? "Dành cho Employer" : "Dành cho Worker"}</p><h3 className="mt-2 text-title-sub font-black text-ink">{active.title}</h3><p className="mt-3 max-w-[65ch] text-body-sm text-ink-soft">{active.intro}</p>
        <ol className="mt-8 space-y-0">{active.steps.map((step,i)=>{const Icon=icons[i];return <li key={step} className="relative flex gap-4 pb-5 last:pb-0"><span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface-cream text-ink-amber"><Icon size={18} aria-hidden="true"/></span>{i<active.steps.length-1&&<span aria-hidden="true" className="absolute left-5 top-10 h-[calc(100%-1.5rem)] w-px bg-ink/15"/>}<div className="min-w-0 pt-2"><span className="text-body-xs font-bold text-ink-muted">BƯỚC 0{i+1}</span><p className="mt-1 font-black text-ink">{step}</p></div></li>})}</ol>
      </div></div>
    </Container></section>
    <section className="bg-surface-navy py-section-y"><Container><SectionHeading eyebrow="Một hành trình chung" title="Theo dõi tiến trình qua từng mốc." light description="Mỗi mốc phản ánh một sự kiện riêng trong quá trình thực hiện ca."/><ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{[[Search,"Matching"],[UserCheck,"Confirmation"],[QrCode,"Attendance"],[Check,"Completion"],[Star,"Review"]].map(([Icon,label],i)=>{const StepIcon=Icon as typeof Check;return <li key={label as string} className="relative flex min-h-32 flex-col justify-between border-t-2 border-brand-yellow/60 pt-4 lg:min-h-40"><span className="text-body-xs font-bold text-brand-yellow">MỐC 0{i+1}</span><StepIcon className="absolute right-1 top-4 text-white/50" size={20} aria-hidden="true"/><h3 className="text-title-sub font-black text-white">{label as string}</h3>{i<4&&<ArrowRight className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-brand-yellow lg:block" size={20} aria-hidden="true"/>}</li>})}</ol>
      <p className="mt-8 max-w-3xl border-l-2 border-brand-yellow pl-4 text-body-sm leading-relaxed text-white/70">Xác nhận thanh toán, hoàn thành ca, giải ngân và chi trả cho Worker là các trạng thái khác nhau. Một mốc không tự động xác nhận mốc còn lại.</p>
    </Container></section>
    <FinalCTA title="Biết rõ từng bước trước khi bắt đầu." description="Chọn cách tham gia phù hợp và trao đổi với JobFree về pilot." label="Bắt đầu với JobFree"/>
  </>;
}

function ProcessPreview(){return <div className="relative mx-auto grid w-full max-w-[470px] grid-cols-[1fr_1fr] items-center gap-3 px-2 pb-6 pt-10 sm:gap-6 sm:px-4" aria-label="Minh họa giao diện điện thoại cho Worker và Employer"><span className="absolute right-1 top-0 rounded-full border border-ink/10 bg-white px-3 py-1 text-[0.65rem] font-bold text-ink-muted">Giao diện minh họa</span><PhoneCard audience="Worker" title="Tìm ca phù hợp" icon={<BriefcaseBusiness size={16}/>}><div className="mt-4 rounded-xl border border-ink/10 bg-white p-3"><p className="text-[0.62rem] font-bold text-ink-muted">LOẠI CÔNG VIỆC</p><p className="mt-1 text-[0.78rem] font-black">Ca làm linh hoạt</p><div className="mt-3 grid gap-2 text-[0.65rem] text-ink-soft"><span className="flex items-center gap-2"><CalendarDays size={13}/>Thời gian rõ ràng</span><span className="flex items-center gap-2"><MapPin size={13}/>Địa điểm cụ thể</span></div><p className="mt-3 border-t border-ink/10 pt-3 text-[0.66rem] font-bold text-ink">Xem đầy đủ thông tin trước khi nhận</p></div><div className="mt-3 rounded-lg bg-brand-yellow px-2 py-2 text-center text-[0.65rem] font-black">Xem chi tiết</div></PhoneCard><PhoneCard audience="Employer" title="Tạo thông tin ca" icon={<ClipboardList size={16}/>}><div className="mt-4 space-y-2"><MockField label="Công việc" value="Mô tả nhiệm vụ"/><MockField label="Thời gian" value="Ngày và khung giờ"/><MockField label="Địa điểm" value="Nơi làm việc"/><MockField label="Mức chi trả" value="Hiển thị trước khi đăng"/></div><div className="mt-3 flex items-center gap-2 rounded-lg border border-ink/10 bg-surface-cream p-2 text-[0.58rem] font-bold text-ink-muted"><ShieldCheck size={14} className="shrink-0"/>Kiểm tra thông tin trước khi đăng</div></PhoneCard><span className="col-span-2 text-center text-[0.62rem] font-medium text-ink-muted">Minh họa khái niệm, không phải ảnh chụp sản phẩm.</span></div>}

function PhoneCard({audience,title,icon,children}:{audience:string;title:string;icon:React.ReactNode;children:React.ReactNode}){return <div className="relative rounded-[2rem] border-[5px] border-ink bg-ink p-1.5 shadow-[0_18px_36px_rgba(16,16,16,0.2)]"><div className="min-h-[300px] rounded-[1.55rem] bg-surface-cream px-3 pb-4 pt-5 sm:min-h-[350px] sm:px-4"><div className="mx-auto mb-4 h-3 w-12 rounded-full bg-ink"/><div className="flex items-center gap-2 text-ink"><span className="grid h-8 w-8 place-items-center rounded-full bg-brand-yellow">{icon}</span><div><p className="text-[0.54rem] font-bold uppercase tracking-wider text-ink-muted">{audience}</p><p className="text-[0.72rem] font-black">{title}</p></div></div>{children}</div></div>}
function MockField({label,value}:{label:string;value:string}){return <div className="rounded-lg border border-ink/10 bg-white px-2.5 py-2"><p className="text-[0.52rem] font-bold text-ink-muted">{label}</p><p className="mt-0.5 text-[0.62rem] font-bold text-ink">{value}</p></div>}
