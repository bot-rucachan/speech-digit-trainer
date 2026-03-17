import { useEffect, useMemo, useRef, useState } from 'react'

type RoundStatus = 'idle' | 'playing' | 'input' | 'correct' | 'wrong'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function randomDigits(length: number) {
  return Array.from({ length }, () => Math.floor(Math.random() * 10))
}

async function speakOne(text: string, rate: number) {
  if (!('speechSynthesis' in window)) return

  await new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ja-JP'
    u.rate = rate
    u.pitch = 1

    const jpVoice = window
      .speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith('ja'))

    if (jpVoice) u.voice = jpVoice

    u.onend = () => resolve()
    u.onerror = () => resolve()
    window.speechSynthesis.speak(u)
  })
}

function App() {
  const [level, setLevel] = useState(1)
  const [sequence, setSequence] = useState<number[]>([])
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<RoundStatus>('idle')
  const [message, setMessage] = useState('スタートで数字を読み上げます')

  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const digitCount = 2 + level
  const speechRate = Math.min(1.25, 0.85 + level * 0.03)
  const gapMs = Math.max(240, 650 - level * 25)

  const supportsSpeech = useMemo(() => 'speechSynthesis' in window, [])

  const playSequence = async (digits: number[]) => {
    if (!supportsSpeech) return
    window.speechSynthesis.cancel()

    setStatus('playing')
    setMessage('再生中  よく聞いてね')

    await sleep(350)
    for (let i = 0; i < digits.length; i++) {
      if (!aliveRef.current) return
      await speakOne(String(digits[i]), speechRate)
      await sleep(gapMs)
    }

    if (!aliveRef.current) return
    setStatus('input')
    setMessage('前から順に入力して送信')
  }

  const startRound = async () => {
    const digits = randomDigits(digitCount)
    setSequence(digits)
    setInput('')
    await playSequence(digits)
  }

  const replay = async () => {
    if (sequence.length === 0) return
    setInput('')
    await playSequence(sequence)
  }

  const submit = async () => {
    if (status !== 'input') return

    const normalized = input.replace(/\s+/g, '')
    const answer = sequence.join('')

    if (normalized === answer) {
      setStatus('correct')
      setMessage(`正解  次はレベル ${level + 1}`)
      await sleep(600)
      setLevel((v) => v + 1)
      await startRound()
      return
    }

    setStatus('wrong')
    setMessage(`不正解  正解は ${answer}  もう一回`) 
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center justify-center p-4">
      <section className="w-full rounded-2xl border border-white/20 bg-black/30 p-6 shadow-2xl backdrop-blur">
        <h1 className="text-2xl font-bold text-white">数字リスニング記憶ゲーム</h1>
        <p className="mt-1 text-sm text-slate-300">Web Speech API で数字を読み上げ  前から順に入力</p>

        {!supportsSpeech && (
          <p className="mt-4 rounded-md border border-rose-400/40 bg-rose-500/20 p-3 text-sm text-rose-100">
            このブラウザは Web Speech API に未対応です
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-slate-900/70 p-3">レベル  <span className="font-semibold text-white">{level}</span></div>
          <div className="rounded-lg bg-slate-900/70 p-3">桁数  <span className="font-semibold text-white">{digitCount}</span></div>
        </div>

        <p className="mt-4 rounded-lg bg-slate-800/70 p-3 text-sm text-slate-100">{message}</p>

        <div className="mt-4 flex gap-2">
          <button
            onClick={startRound}
            disabled={!supportsSpeech || status === 'playing'}
            className="rounded-lg bg-indigo-500 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            スタート
          </button>
          <button
            onClick={replay}
            disabled={sequence.length === 0 || status === 'playing'}
            className="rounded-lg bg-slate-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            もう一回聞く
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/[^0-9\s]/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
            }}
            placeholder="例 12345"
            disabled={status !== 'input'}
            className="w-full rounded-lg border border-slate-500 bg-slate-900 px-3 py-2 tracking-[0.2em] text-white outline-none disabled:opacity-60"
          />
          <button
            onClick={submit}
            disabled={status !== 'input'}
            className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            送信
          </button>
        </div>
      </section>
    </main>
  )
}

export default App
