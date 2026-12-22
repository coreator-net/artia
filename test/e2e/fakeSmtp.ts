/**
 * 整合測試用的假 SMTP 伺服器：只說最基本的 SMTP（不加密、接受任何 AUTH），把收到的信留下來檢查。
 *
 * 只聽 127.0.0.1、埠由作業系統指定（listen 0），不會跟任何固定埠撞到。
 * 被測的站照正式設定走真正的 nodemailer SMTP 流程，測試只把主機與埠指過來。
 */
import { createServer, type AddressInfo, type Socket } from 'node:net'

export interface ReceivedMail {
  from: string
  to: string[]
  /** 原始 DATA（含標頭） */
  data: string
}

export interface FakeSmtp {
  port: number
  received: ReceivedMail[]
  close: () => Promise<void>
}

export async function startFakeSmtp(): Promise<FakeSmtp> {
  const received: ReceivedMail[] = []
  const sockets = new Set<Socket>()

  const server = createServer((socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    socket.setEncoding('utf8')

    let buffer = ''
    let inData = false
    let current: ReceivedMail = { from: '', to: [], data: '' }
    const reply = (line: string) => socket.write(`${line}\r\n`)

    reply('220 fake-smtp ready')

    socket.on('data', (chunk: string) => {
      buffer += chunk
      while (true) {
        if (inData) {
          const end = buffer.indexOf('\r\n.\r\n')
          if (end === -1) return
          current.data = buffer.slice(0, end)
          buffer = buffer.slice(end + 5)
          inData = false
          received.push(current)
          current = { from: '', to: [], data: '' }
          reply('250 OK queued')
          continue
        }
        const eol = buffer.indexOf('\r\n')
        if (eol === -1) return
        const line = buffer.slice(0, eol)
        buffer = buffer.slice(eol + 2)
        const command = line.slice(0, 4).toUpperCase()

        if (command === 'EHLO') {
          // 只宣告 AUTH PLAIN：帳密一行送完，不必處理多步驟的 AUTH LOGIN
          socket.write('250-fake-smtp\r\n250-AUTH PLAIN\r\n250 8BITMIME\r\n')
        } else if (command === 'HELO') {
          reply('250 fake-smtp')
        } else if (command === 'AUTH') {
          if (/^AUTH PLAIN \S+/i.test(line)) reply('235 Authentication successful')
          else reply('504 Unrecognized authentication type')
        } else if (command === 'MAIL') {
          current.from = line.replace(/^MAIL FROM:\s*/i, '').replace(/[<>]/g, '').split(' ')[0] ?? ''
          reply('250 OK')
        } else if (command === 'RCPT') {
          current.to.push(line.replace(/^RCPT TO:\s*/i, '').replace(/[<>]/g, '').split(' ')[0] ?? '')
          reply('250 OK')
        } else if (command === 'DATA') {
          inData = true
          reply('354 End data with <CR><LF>.<CR><LF>')
        } else if (command === 'QUIT') {
          reply('221 Bye')
          socket.end()
          return
        } else if (command === 'RSET' || command === 'NOOP') {
          reply('250 OK')
        } else {
          reply('502 Command not implemented')
        }
      }
    })
  })

  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo

  return {
    port,
    received,
    close: () => new Promise<void>((resolve) => {
      for (const socket of sockets) socket.destroy()
      server.close(() => resolve())
    }),
  }
}
