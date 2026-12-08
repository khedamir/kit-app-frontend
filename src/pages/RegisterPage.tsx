import { useRegistration } from "@/hooks/useRegistration";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, GraduationCap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { JournalStudentSearch } from "@/components/JournalStudentSearch";

export function RegisterPage() {
  const {
    step,
    student,
    mode,
    isChecking,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    isLoading,
    emailCode,
    setEmailCode,
    resendSeconds,
    selectStudent,
    sendCode,
    handleSubmit,
    chooseAnotherStudent,
    goBack,
  } = useRegistration();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:py-12 relative">
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/5" />
      <Card className="w-full max-w-lg relative bg-card/95 border-border/50">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center"><GraduationCap className="w-7 h-7 text-primary" /></div>
          <div><CardTitle className="text-2xl font-bold">Добро пожаловать в KIT</CardTitle><CardDescription className="mt-2">Найди себя в учебном журнале и создай аккаунт</CardDescription></div>
          <ol aria-label="Шаги регистрации" className="flex items-center justify-center gap-3 sm:gap-6 text-sm">
            <li aria-current={step === 1 ? "step" : undefined} className="flex items-center gap-2 text-primary"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">{step >= 2 ? <Check className="h-3 w-3" /> : "1"}</span>Студент</li>
            <li aria-current={step === 2 ? "step" : undefined} className={`flex items-center gap-2 ${step === 2 ? "text-primary" : "text-muted-foreground"}`}><span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">2</span>Аккаунт</li>
            <li aria-current={step === 3 ? "step" : undefined} className={`flex items-center gap-2 ${step === 3 ? "text-primary" : "text-muted-foreground"}`}><span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted">3</span>Почта</li>
          </ol>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className={step === 1 ? "space-y-5" : "hidden"}>
              <JournalStudentSearch value={student} onChange={value => { void selectStudent(value); }} />
              <p className="text-xs text-muted-foreground">Если твоей записи нет или данные неверны, обратись в учебную часть.</p>
            </div>
            {step === 2 && <>
              <div className="rounded-xl bg-muted/50 p-4"><p className="font-medium">{student?.full_name}</p><p className="text-sm text-muted-foreground">{student?.group_name}</p><button type="button" className="text-xs text-primary mt-2 underline underline-offset-4" disabled={isLoading} onClick={chooseAnotherStudent}>Выбрать другого студента</button></div>
              <div className="space-y-2"><Label htmlFor="email">{mode === "restore" ? "Прежняя электронная почта" : "Электронная почта"}</Label><Input id="email" type="email" required maxLength={255} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" disabled={isLoading} /></div>
              <div className={mode === "create" ? "grid sm:grid-cols-2 gap-4" : "space-y-4"}>
                <div className="space-y-2"><Label htmlFor="password">{mode === "restore" ? "Прежний пароль" : "Новый пароль"}</Label><Input id="password" type="password" required minLength={6} maxLength={1024} autoComplete={mode === "restore" ? "current-password" : "new-password"} value={password} onChange={event => setPassword(event.target.value)} disabled={isLoading} /></div>
                {mode === "create" && <div className="space-y-2"><Label htmlFor="confirmPassword">Повтори пароль</Label><Input id="confirmPassword" type="password" required minLength={6} maxLength={1024} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} disabled={isLoading} /></div>}
              </div>
              <p className="text-xs text-muted-foreground">{mode === "restore" ? "Найден удалённый аккаунт. Введи прежнюю почту и пароль, чтобы вернуть профиль и сохранённые данные." : "Придумай пароль длиной не менее 6 символов."}</p>
            </>}
            {step === 3 && <div className="space-y-4">
              <div><h2 className="font-semibold">Подтверди электронную почту</h2><p className="text-sm text-muted-foreground mt-1">Код отправлен на <span className="break-all font-medium">{email}</span>. Он действует 10 минут. Если письма нет, проверь папку «Спам».</p></div>
              <div className="space-y-2"><Label htmlFor="email-code">Код из письма</Label><Input id="email-code" value={emailCode} onChange={event => setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus disabled={isLoading} placeholder="000000" className="text-center text-xl tracking-widest" /></div>
              <Button type="button" variant="outline" disabled={isLoading || resendSeconds > 0} onClick={() => { void sendCode(); }}>{resendSeconds > 0 ? `Отправить снова через ${resendSeconds} с` : "Отправить код повторно"}</Button>
            </div>}
            {step === 1 && isChecking && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Проверяем аккаунт…</p>}
            {step === 1 && mode === "active" && <p role="status" className="text-sm">У этого студента уже есть действующий аккаунт. <Link to="/login" className="text-primary underline">Войти в аккаунт</Link></p>}
            {step === 1 && student && !isChecking && !mode && error && <Button type="button" variant="outline" onClick={() => { void selectStudent(student); }}>Повторить проверку</Button>}
            {error && <div role="alert" className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</div>}
            {step >= 2 && <div className="flex gap-3">
              <Button type="button" variant="outline" disabled={isLoading} onClick={goBack}><ArrowLeft className="h-4 w-4" />Назад</Button>
              <Button type="submit" className="flex-1" disabled={isLoading || (step === 3 && emailCode.length !== 6)}>{isLoading ? <><Loader2 className="animate-spin" />Проверяем данные…</> : step === 2 ? "Продолжить" : mode === "create" ? "Создать аккаунт" : "Подтвердить"}</Button>
            </div>}
            <p className="text-center text-sm text-muted-foreground">Уже есть аккаунт? <Link className="text-primary hover:underline" to="/login">Войти</Link></p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
