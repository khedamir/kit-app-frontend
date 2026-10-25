import { useState } from "react";
import { ClipboardList, Pencil, RefreshCw } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/error-handler";
import type { CollegeService, ServiceCategory, ServiceRequest } from "@/api/services";
import { useCollegeServices, useServiceCategories, useServiceRequests, useSaveCollegeService, useSaveServiceCategory, useReviewServiceRequest } from "@/hooks/useServices";

const emptyService = { name: "", description: "", category_id: "", price_som: "", is_active: true };
const statusLabels = { pending: "Ожидает решения", approved: "Одобрена", rejected: "Отклонена" };

export function ServicesManagementPage() {
  const { showSuccess } = useToast();
  const [tab, setTab] = useState("services");
  const [error, setError] = useState("");
  const [categoryForm, setCategoryForm] = useState({ name: "", is_active: true });
  const [categoryId, setCategoryId] = useState<number>();
  const [serviceForm, setServiceForm] = useState(emptyService);
  const [serviceId, setServiceId] = useState<number>();
  const [status, setStatus] = useState("pending");
  const [filterCategory, setFilterCategory] = useState("");
  const [page, setPage] = useState(1);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [decision, setDecision] = useState<{ item: ServiceRequest; action: "approve" | "reject" } | null>(null);
  const categories = useServiceCategories();
  const services = useCollegeServices();
  const requests = useServiceRequests(status, filterCategory, page);
  const saveCategory = useSaveServiceCategory();
  const saveService = useSaveCollegeService();
  const review = useReviewServiceRequest();

  const report = (err: unknown) => setError(getApiErrorMessage(err, "Не удалось выполнить действие"));
  const editCategory = (item: ServiceCategory) => {
    setError(""); setCategoryId(item.id); setCategoryForm({ name: item.name, is_active: item.is_active });
  };
  const editService = (item: CollegeService) => {
    setError(""); setServiceId(item.id);
    setServiceForm({ name: item.name, description: item.description || "", category_id: String(item.category_id), price_som: String(item.price_som), is_active: item.is_active });
  };

  const categoryOptions = (categories.data || []).map(item => ({ value: String(item.id), label: `${item.name}${item.is_active ? "" : " (в архиве)"}` }));
  const fieldClass = "w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm";

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <BackButton to="/admin" label="Назад в панель администратора" />
      <div className="flex items-center gap-3"><ClipboardList className="h-7 w-7 text-primary" /><h1 className="text-2xl font-bold">Услуги колледжа</h1></div>
      <p className="text-muted-foreground">Управляйте услугами и категориями, рассматривайте заявки студентов. Оплата — в SOM.</p>
      {error && <div role="alert" className="rounded-md bg-destructive/10 p-3 text-destructive">{error}</div>}
      <Tabs value={tab} onValueChange={value => { setTab(value); setError(""); setDecision(null); }}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="services">Услуги</TabsTrigger>
          <TabsTrigger value="categories">Категории</TabsTrigger>
          <TabsTrigger value="requests">Заявки</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4">
          <Card><CardHeader><CardTitle>{categoryId ? "Редактирование категории" : "Новая категория"}</CardTitle></CardHeader>
            <CardContent><form className="space-y-4" onSubmit={async e => {
              e.preventDefault(); setError("");
              try {
                await saveCategory.mutateAsync({ id: categoryId, ...categoryForm });
                setCategoryId(undefined); setCategoryForm({ name: "", is_active: true }); showSuccess("Категория сохранена");
              } catch (err) { report(err); }
            }}>
              <div className="space-y-2"><Label htmlFor="category-name">Название категории</Label><Input id="category-name" required maxLength={200} value={categoryForm.name} onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })} placeholder="Например: Учебная работа" /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={categoryForm.is_active} onChange={e => setCategoryForm({ ...categoryForm, is_active: e.target.checked })} />Активная категория</label>
              <div className="flex gap-2"><Button disabled={saveCategory.isPending}>{saveCategory.isPending ? "Сохранение…" : "Сохранить"}</Button>{categoryId && <Button type="button" variant="outline" onClick={() => { setCategoryId(undefined); setCategoryForm({ name: "", is_active: true }); }}>Отмена</Button>}</div>
            </form></CardContent>
          </Card>
          <p className="text-sm text-muted-foreground">Снимите отметку активности, чтобы убрать категорию из доступных для новых заявок. История заявок сохранится.</p>
          {categories.isPending ? <p>Загрузка категорий…</p> : categories.isError ? <p role="alert">Не удалось загрузить категории. <Button variant="outline" onClick={() => categories.refetch()}>Повторить</Button></p> : !categories.data?.length ? <p>Категорий пока нет. Добавьте первую категорию.</p> : categories.data.map(item => (
            <Card key={item.id}><CardContent className="flex items-center justify-between gap-3 p-4"><div><p className="font-medium">{item.name}</p><p className="text-sm text-muted-foreground">{item.is_active ? "Активна" : "В архиве"}</p></div><Button variant="outline" onClick={() => editCategory(item)}><Pencil className="h-4 w-4" />Изменить</Button></CardContent></Card>
          ))}
        </TabsContent>

        <TabsContent value="services" className="space-y-4">
          <Card><CardHeader><CardTitle>{serviceId ? "Редактирование услуги" : "Новая услуга"}</CardTitle></CardHeader>
            <CardContent><form className="space-y-4" onSubmit={async e => {
              e.preventDefault(); setError("");
              try {
                await saveService.mutateAsync({ id: serviceId, ...serviceForm, category_id: Number(serviceForm.category_id), price_som: Number(serviceForm.price_som) });
                setServiceId(undefined); setServiceForm(emptyService); showSuccess("Услуга сохранена");
              } catch (err) { report(err); }
            }}>
              <div className="space-y-2"><Label htmlFor="service-name">Название услуги</Label><Input id="service-name" required maxLength={200} value={serviceForm.name} onChange={e => setServiceForm({ ...serviceForm, name: e.target.value })} placeholder="Например: Закрытие отработки" /></div>
              <div className="space-y-2"><Label htmlFor="service-description">Описание и условия</Label><textarea id="service-description" className={fieldClass} rows={3} maxLength={5000} value={serviceForm.description} onChange={e => setServiceForm({ ...serviceForm, description: e.target.value })} /></div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2"><p className="text-sm font-medium">Категория</p><Select value={serviceForm.category_id} onChange={value => setServiceForm({ ...serviceForm, category_id: value })} options={categoryOptions} placeholder="Выберите категорию" /></div>
                <div className="space-y-2"><Label htmlFor="service-price">Цена в SOM</Label><Input id="service-price" type="number" min={1} max={2147483647} step={1} required value={serviceForm.price_som} onChange={e => setServiceForm({ ...serviceForm, price_som: e.target.value })} /></div>
              </div>
              {categories.isError && <p role="alert" className="text-destructive">Не удалось загрузить категории. <Button type="button" variant="outline" onClick={() => categories.refetch()}>Повторить</Button></p>}
              {!categories.isPending && !categories.isError && !categories.data?.some(item => item.is_active) && <p className="text-sm text-muted-foreground">Сначала добавьте активную категорию на вкладке «Категории».</p>}
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={serviceForm.is_active} onChange={e => setServiceForm({ ...serviceForm, is_active: e.target.checked })} />Активная услуга</label>
              <div className="flex gap-2"><Button disabled={saveService.isPending || !serviceForm.category_id}>{saveService.isPending ? "Сохранение…" : "Сохранить"}</Button>{serviceId && <Button type="button" variant="outline" onClick={() => { setServiceId(undefined); setServiceForm(emptyService); }}>Отмена</Button>}</div>
            </form></CardContent>
          </Card>
          <p className="text-sm text-muted-foreground">Неактивные услуги и услуги архивных категорий недоступны для новых заявок. Изменение цены и категории не меняет уже поданные заявки.</p>
          {services.isPending ? <p>Загрузка услуг…</p> : services.isError ? <p role="alert">Не удалось загрузить услуги. <Button variant="outline" onClick={() => services.refetch()}>Повторить</Button></p> : !services.data?.length ? <p>Услуг пока нет.</p> : services.data.map(item => (
            <Card key={item.id}><CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="font-medium break-words">{item.name} · {item.price_som} SOM</p><p className="text-sm text-muted-foreground">{item.category_name} · {item.is_active && categories.data?.find(category => category.id === item.category_id)?.is_active ? "Активна" : "В архиве / категория неактивна"}</p>{item.description && <p className="text-sm whitespace-pre-wrap break-words mt-2">{item.description}</p>}</div><Button variant="outline" onClick={() => editService(item)}><Pencil className="h-4 w-4" />Изменить</Button></CardContent></Card>
          ))}
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select value={filterCategory} onChange={value => { setFilterCategory(value); setPage(1); setDecision(null); }} options={[{ value: "", label: "Все категории" }, ...categoryOptions]} />
            <Select value={status} onChange={value => { setStatus(value); setPage(1); setDecision(null); }} options={[{ value: "", label: "Все статусы" }, ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))]} />
            <Button variant="outline" onClick={() => requests.refetch()} disabled={requests.isFetching}><RefreshCw className="h-4 w-4" />Обновить</Button>
          </div>
          {categories.isError && <p role="alert" className="text-destructive">Не удалось загрузить категории для фильтра. <Button variant="outline" onClick={() => categories.refetch()}>Повторить</Button></p>}
          <p className="text-sm text-muted-foreground">Выберите категорию своей зоны ответственности. При одобрении SOM списываются автоматически. Решение не изменяет учебный журнал: услугу необходимо выполнить в колледже.</p>
          {requests.isPending ? <p>Загрузка заявок…</p> : requests.isError ? <p role="alert" className="text-destructive">Не удалось загрузить заявки. Нажмите «Обновить», чтобы повторить.</p> : !requests.data?.requests.length ? <p className="py-8 text-center text-muted-foreground">Заявок по выбранным фильтрам пока нет.</p> : requests.data.requests.map(item => (
            <Card key={item.id}><CardHeader><CardTitle className="text-lg break-words">#{item.id} · {item.service_name}</CardTitle></CardHeader><CardContent className="space-y-3">
              <p className="text-sm">{item.category_name} · <strong>{item.price_som} SOM</strong> · {statusLabels[item.status]}</p>
              <p className="break-words">{item.student.name || item.student.email} · {item.student.group_name || "Группа не указана"}</p>
              <p className="text-sm text-muted-foreground">Баланс: {item.student.total_som} SOM · Подана: {new Date(item.created_at + "Z").toLocaleString("ru-RU")}</p>
              {item.student_comment && <p className="text-sm whitespace-pre-wrap break-words">Комментарий студента: {item.student_comment}</p>}
              {item.status === "pending" ? <>
                <Label htmlFor={`comment-${item.id}`}>Комментарий администратора</Label>
                <textarea id={`comment-${item.id}`} className={fieldClass} maxLength={1000} rows={2} value={comments[item.id] || ""} onChange={e => setComments({ ...comments, [item.id]: e.target.value })} />
                {decision?.item.id === item.id ? <div className="rounded-md border p-3 space-y-3">
                  <p>{decision.action === "approve" ? `Одобрить заявку и списать ${item.price_som} SOM у студента?` : "Отклонить заявку без списания SOM?"}</p>
                  <div className="flex flex-wrap gap-2"><Button disabled={review.isPending} onClick={async () => {
                    setError("");
                    try {
                      await review.mutateAsync({ id: item.id, decision: decision.action, admin_comment: comments[item.id] || "" });
                      setDecision(null); showSuccess("Заявка обработана");
                    } catch (err) { report(err); await requests.refetch(); }
                  }}>{review.isPending ? "Обработка…" : "Подтвердить"}</Button><Button variant="outline" disabled={review.isPending} onClick={() => setDecision(null)}>Отмена</Button></div>
                </div> : <div className="flex flex-wrap gap-2"><Button disabled={review.isPending} onClick={() => setDecision({ item, action: "approve" })}>Одобрить</Button><Button variant="outline" disabled={review.isPending} onClick={() => setDecision({ item, action: "reject" })}>Отклонить</Button></div>}
              </> : <div className="text-sm text-muted-foreground space-y-1">{item.admin_comment && <p className="whitespace-pre-wrap break-words">Решение: {item.admin_comment}</p>}<p>{item.reviewer_email || "Администратор удалён"}{item.reviewed_at && ` · ${new Date(item.reviewed_at + "Z").toLocaleString("ru-RU")}`}</p></div>}
            </CardContent></Card>
          ))}
          {requests.data && requests.data.pages > 1 && <div className="flex flex-wrap items-center gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => { setPage(page - 1); setDecision(null); }}>Назад</Button><span>{page} / {requests.data.pages} · Всего: {requests.data.total}</span><Button variant="outline" disabled={page >= requests.data.pages} onClick={() => { setPage(page + 1); setDecision(null); }}>Далее</Button></div>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
