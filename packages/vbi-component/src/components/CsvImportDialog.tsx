import type { DatasetColumn, DataType } from '@visactor/vquery'
import { FileUp } from 'lucide-react'
import { useRef, useState } from 'react'

import { useTranslation } from '../i18n'
import { parseCsvAsync } from '../query/csvWorker'
import { type LoadedDataset, normalizeCsvRows } from '../query/localDataset'
import { inferFields } from '../query/sourceFields'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog'
import { Input } from './ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

const DATA_TYPES: readonly DataType[] = ['string', 'number', 'date', 'datetime', 'timestamp']

interface CsvImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (dataset: LoadedDataset) => void
}

export function CsvImportDialog({ open, onOpenChange, onImport }: CsvImportDialogProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [headers, setHeaders] = useState<string[]>([])
  const [rawRows, setRawRows] = useState<string[][]>([])
  const [schema, setSchema] = useState<DatasetColumn[]>([])
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const reset = () => {
    setStep(1)
    setHeaders([])
    setRawRows([])
    setSchema([])
    setError(null)
    setDragging(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset()
    }
    onOpenChange(nextOpen)
  }

  const processFile = async (file: File) => {
    setError(null)
    try {
      const text = await file.text()
      const [headerRow = [], ...dataRows] = await parseCsvAsync(text)
      const trimmedHeaders = headerRow.map((h, index) => h.trim() || `col_${index + 1}`)
      if (!headerRow.some((h) => h.trim().length > 0)) {
        setError(t('sql_vq_csv_empty_error'))
        return
      }
      const inferred = inferFields(trimmedHeaders, dataRows).map<DatasetColumn>((field) => ({
        name: field.name,
        type: field.type,
      }))
      setHeaders(trimmedHeaders)
      setRawRows(dataRows)
      setSchema(inferred)
      setStep(2)
    } catch {
      setError(t('sql_vq_csv_parse_error'))
    }
  }

  const handleConfirm = () => {
    const dataset = normalizeCsvRows(headers, rawRows, schema)
    onImport(dataset)
    handleClose(false)
  }

  const typeLabel = (type: DataType) => {
    if (type === 'string') return t('text')
    if (type === 'number') return t('number')
    if (type === 'date') return t('sql_vq_field_type_date')
    return t('sql_vq_field_type_datetime')
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={step === 2 ? 'sm:max-w-2xl' : 'sm:max-w-md'}>
        <DialogHeader>
          <DialogTitle>{step === 1 ? t('sql_vq_csv_upload_title') : t('sql_vq_csv_schema_title')}</DialogTitle>
          <DialogDescription>
            {step === 1 ? t('sql_vq_csv_drop_subhint') : t('sql_vq_csv_rows_detected', { count: rawRows.length })}
          </DialogDescription>
        </DialogHeader>

        {step === 1 ? (
          <div className='grid gap-3'>
            <input
              ref={fileInputRef}
              type='file'
              accept='.csv,text/csv'
              className='hidden'
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  void processFile(file)
                }
              }}
            />
            <button
              type='button'
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                const file = event.dataTransfer.files?.[0]
                if (file) {
                  void processFile(file)
                }
              }}
              className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors cursor-pointer ${
                dragging
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-muted/35 hover:border-foreground/25 hover:bg-accent/70'
              }`}
            >
              <FileUp className='size-7 text-muted-foreground' strokeWidth={1.5} />
              <span className='text-sm font-medium text-foreground'>{t('sql_vq_csv_drop_hint')}</span>
              <span className='text-xs text-muted-foreground'>{t('sql_vq_csv_drop_subhint')}</span>
            </button>
            {error && (
              <p role='alert' className='text-xs text-destructive'>
                {error}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className='vbi-ce-scroll max-h-72 overflow-y-auto rounded-md border'>
              <table className='w-full border-collapse text-xs'>
                <thead className='sticky top-0 bg-muted/70 text-left text-muted-foreground backdrop-blur-xs'>
                  <tr className='border-b'>
                    <th className='px-3 py-2 font-medium'>{t('sql_vq_csv_col_original')}</th>
                    <th className='px-3 py-2 font-medium'>{t('sql_vq_csv_col_name')}</th>
                    <th className='px-3 py-2 font-medium'>{t('sql_vq_csv_col_type')}</th>
                  </tr>
                </thead>
                <tbody>
                  {schema.map((col, index) => (
                    <tr key={`${headers[index]}-${index}`} className='border-b last:border-b-0'>
                      <td className='px-3 py-1.5 font-mono text-muted-foreground'>{headers[index]}</td>
                      <td className='px-3 py-1.5'>
                        <Input
                          value={col.name}
                          className='h-7 text-xs md:text-xs'
                          onChange={(event) => {
                            const next = schema.slice()
                            next[index] = { ...next[index], name: event.target.value }
                            setSchema(next)
                          }}
                        />
                      </td>
                      <td className='px-3 py-1.5'>
                        <Select
                          value={col.type}
                          onValueChange={(value) => {
                            const next = schema.slice()
                            next[index] = { ...next[index], type: value as DataType }
                            setSchema(next)
                          }}
                        >
                          <SelectTrigger size='xs' className='w-32 bg-background text-xs'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DATA_TYPES.map((type) => (
                              <SelectItem key={type} value={type} className='text-xs'>
                                {typeLabel(type)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DialogFooter>
              <Button type='button' variant='ghost' size='sm' onClick={() => setStep(1)}>
                {t('sql_vq_back')}
              </Button>
              <Button type='button' size='sm' onClick={handleConfirm}>
                {t('sql_vq_confirm')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
