import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Coins, Loader2, RefreshCw } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useMyServiceRequests, useStudentServices, useSubmitServiceRequest } from "@/hooks/useServices";
import { getApiErrorMessage } from "@/lib/error-handler";
import type { CollegeService } from "@/api/services";

const statusLabels = { pending: "Ожидает решения", approved: "Одобрена", rejected: "Отклонена" };

export function ServicesPage() {
  const [tab, setTab] = useState("catalog");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<CollegeService | null>(null);
  const [comment, setComment] = useState("");
  const [submitError, setSubmitError] = useState("");
  const catalog = useStudentServices();
  const requests = useMyServiceRequests(page);
  const submit = useSubmitServiceRequest();
  const { showSuccess } = useToast();
  const queryClient = useQueryClient();
  const services = catalog.data?.services || [];
  const balance = catalog.data?.balance_som;
  useEffect(() => {
    if (balance !== undefined) {
      void queryClient.invalidateQueries({ queryKey: ["student"] });
    }
  }, [balance, queryClient]);
  const categories = [...new Map(services.map(item => [String(item.category_id), item.category_name])).entries()];
  const visible = services.filter(item => !category || String(item.category_id) === category);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <BackButton to="/profile" label="Назад в профиль" />
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3"><ClipboardList className="h-7 w-7 text-primary" />Услуги колледжа</h1>
        <p className="text-muted-foreground">Выбери услугу и отправь заявку администратору. SOM спишутся только после одобрения.</p>
      </div>
      <Card><CardContent className="pt-6 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-muted-foreground"><Coins className="h-5 w-5" />Твой баланс</span>
        <strong>{balance === undefined ? "—" : `${balance} SOM`}</strong>
      </CardContent></Card>
      <Tabs value={tab} onValueChange={value => { setTab(value); if (value === "requests") void requests.refetch(); }}>
        <TabsList><TabsTrigger value="catalog">Услуги</TabsTrigger><TabsTrigger value="requests">Мои заявки</TabsTrigger></TabsList>
        <TabsContent value="catalog" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select className="sm:w-72" value={category} onChange={setCategory} options={[{ value: "", label: "Все категории" }, ...categories.map(([value, label]) => ({ value, label }))]} />
            <Button variant="outline" disabled={catalog.isFetching} onClick={() => catalog.refetch()}><RefreshCw className="h-4 w-4" />Обновить</Button>
          </div>
          {catalog.isPending ? <p className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Загрузка услуг…</p> : catalog.isError ? <p role="alert" className="text-destructive">Не удалось загрузить услуги. Нажми «Обновить», чтобы повторить.</p> : !visible.length ? <p className="text-center py-8 text-muted-foreground">Доступных услуг в этой категории пока нет.</p> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visible.map(item => (
                <Card key={item.id} className="flex flex-col">
                  <CardHeader><p className="text-sm text-muted-foreground">{item.category_name}</p><CardTitle className="text-lg break-words">{item.name}</CardTitle></CardHeader>
                  <CardContent className="flex flex-col flex-1 gap-4">
                    {item.description && <p className="text-sm whitespace-pre-wrap break-words">{item.description}</p>}
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-auto"><strong>{item.price_som} SOM</strong><Button disabled={balance === undefined || balance < item.price_som} onClick={() => { setSelected(item); setComment(""); setSubmitError(""); }}>Подать заявку</Button></div>
                    {balance !== undefined && balance < item.price_som && <p className="text-sm text-muted-foreground">Недостаточно SOM</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="requests" className="space-y-4">
          <Button variant="outline" disabled={requests.isFetching} onClick={() => { void requests.refetch(); void catalog.refetch(); }}><RefreshCw className="h-4 w-4" />Обновить</Button>
          {requests.isPending ? <p>Загрузка заявок…</p> : requests.isError ? <p role="alert" className="text-destructive">Не удалось загрузить заявки. Нажми «Обновить», чтобы повторить.</p> : !requests.data?.requests.length ? <p className="text-center py-8 text-muted-foreground">У тебя пока нет заявок на услуги.</p> : requests.data.requests.map(item => (
            <Card key={item.id}><CardHeader><CardTitle className="text-lg break-words">{item.service_name}</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
              <p>{item.category_name} · <strong>{item.price_som} SOM</strong></p>
              <p className={item.status === "approved" ? "text-green-600" : item.status === "rejected" ? "text-destructive" : "text-muted-foreground"}>{statusLabels[item.status]}</p>
              <p className="text-muted-foreground">Подана: {new Date(item.created_at + "Z").toLocaleString("ru-RU")}</p>
              {item.student_comment && <p className="whitespace-pre-wrap break-words">Твой комментарий: {item.student_comment}</p>}
              {item.admin_comment && <p className="whitespace-pre-wrap break-words">Комментарий администратора: {item.admin_comment}</p>}
              {item.status === "pending" && <p className="text-muted-foreground">SOM пока не списаны и не зарезервированы. При одобрении на балансе должна быть полная стоимость услуги.</p>}
              {item.status === "approved" && <p>Списано {item.price_som} SOM. Для получения услуги следуй указаниям ответственного сотрудника.</p>}
              {item.status === "rejected" && <p>SOM не списывались.</p>}
              {item.reviewed_at && <p className="text-muted-foreground">Рассмотрена: {new Date(item.reviewed_at + "Z").toLocaleString("ru-RU")}</p>}
            </CardContent></Card>
          ))}
          {requests.data && requests.data.pages > 1 && <div className="flex items-center flex-wrap gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Назад</Button><span>{page} / {requests.data.pages}</span><Button variant="outline" disabled={page >= requests.data.pages} onClick={() => setPage(page + 1)}>Далее</Button></div>}
        </TabsContent>
      </Tabs>
      <Dialog open={selected !== null} onOpenChange={open => { if (!open && !submit.isPending) setSelected(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Заявка на услугу</DialogTitle><DialogDescription>{selected?.name} · {selected?.price_som} SOM. Оплата произойдёт после одобрения администратором.</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="service-comment">Комментарий к заявке</Label><textarea id="service-comment" className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" rows={3} maxLength={2000} value={comment} onChange={e => setComment(e.target.value)} placeholder="Укажи, какая помощь нужна, и необходимые подробности" disabled={submit.isPending} /></div>
          {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
          <DialogFooter><Button variant="outline" disabled={submit.isPending} onClick={() => setSelected(null)}>Отмена</Button><Button disabled={submit.isPending || !selected} onClick={async () => {
            if (!selected) return;
            setSubmitError("");
            try {
              await submit.mutateAsync({ service_id: selected.id, student_comment: comment, expected_price_som: selected.price_som });
              setSelected(null); setPage(1); setTab("requests"); showSuccess("Заявка отправлена администратору");
            } catch (err) {
              setSubmitError(getApiErrorMessage(err, "Не удалось отправить заявку"));
              void catalog.refetch();
            }
          }}>{submit.isPending ? "Отправка…" : "Отправить заявку"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
