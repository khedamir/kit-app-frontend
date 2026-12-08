import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useAuthStore } from "@/store/auth";
import { authApi, type JournalStudentOption } from "@/api/auth";
import { getApiErrorMessage } from "@/lib/error-handler";

/** Registration state and requests are separate from the page presentation. */
export function useRegistration() {
  const register = useAuthStore(state => state.register);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [student, setStudent] = useState<JournalStudentOption | null>(null);
  const [mode, setMode] = useState<"create" | "restore" | "active" | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const selectionRequest = useRef(0);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [cooldownEmail, setCooldownEmail] = useState("");
  const [sentTo, setSentTo] = useState<{ email: string; studentId: number; expiresAt: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const normalizedEmail = email.trim().toLowerCase();
  const resendSeconds = cooldownEmail === normalizedEmail ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0;
  useEffect(() => {
    if (!resendAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [resendAt]);

  const selectStudent = async (value: JournalStudentOption | null) => {
    const requestId = ++selectionRequest.current;
    setStudent(value); setMode(null); setError(""); setPassword(""); setConfirmPassword(""); setEmail(""); setEmailCode("");
    setIsChecking(Boolean(value));
    if (!value) return;
    try {
      const nextMode = await authApi.registrationStatus(value.student_workflow_id);
      if (requestId !== selectionRequest.current) return;
      setMode(nextMode);
      if (nextMode !== "active") setStep(2);
    } catch (err) {
      if (requestId === selectionRequest.current) setError(getApiErrorMessage(err, "Не удалось проверить аккаунт. Попробуй ещё раз."));
    } finally {
      if (requestId === selectionRequest.current) setIsChecking(false);
    }
  };

  const sendCode = async () => {
    if (!student || isLoading) return;
    setError(""); setIsLoading(true);
    try {
      const result = await authApi.sendEmailCode(email, student.student_workflow_id);
      setCooldownEmail(normalizedEmail);
      setSentTo({ email: normalizedEmail, studentId: student.student_workflow_id, expiresAt: Date.now() + result.expires_in * 1000 });
      setEmailCode(""); setNow(Date.now()); setResendAt(Date.now() + result.retry_after * 1000); setStep(3);
    } catch (err) {
      if (isAxiosError(err) && typeof err.response?.data?.retry_after === "number") {
        setCooldownEmail(normalizedEmail); setNow(Date.now());
        setResendAt(Date.now() + err.response.data.retry_after * 1000);
      }
      setError(getApiErrorMessage(err, "Не удалось отправить код"));
    } finally { setIsLoading(false); }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setError("");
    if (isLoading) return;
    if (!student || (step !== 2 && step !== 3) || (mode !== "create" && mode !== "restore")) return;
    if (mode === "create" && password !== confirmPassword) { setError("Пароли не совпадают"); return; }
    if (step === 2) {
      if (sentTo?.email === normalizedEmail && sentTo.studentId === student.student_workflow_id && Date.now() < sentTo.expiresAt) {
        setStep(3);
      } else {
        await sendCode();
      }
      return;
    }
    setIsLoading(true);
    try {
      await register({ email, password, student_workflow_id: student.student_workflow_id, mode, email_code: emailCode });
    } catch (err) {
      if (isAxiosError(err)) {
        const code = err.response?.data?.code;
        if (code === "RESTORE_PASSWORD_INVALID" || code === "EMAIL_EXISTS" || code === "STUDENT_EXISTS") setStep(2);
        if (code === "EMAIL_CODE_REQUIRED") { setSentTo(null); setEmailCode(""); }
        if (code === "REGISTRATION_STATE_CHANGED") {
          setStep(1); void selectStudent(student);
        }
      }
      setError(getApiErrorMessage(err, "Не удалось зарегистрироваться"));
    } finally { setIsLoading(false); }
  };

  const chooseAnotherStudent = () => {
    setStep(1);
    void selectStudent(null);
  };

  const goBack = () => {
    setError("");
    setEmailCode("");
    if (step === 3) setStep(2);
    else chooseAnotherStudent();
  };

  return {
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
  };
}
