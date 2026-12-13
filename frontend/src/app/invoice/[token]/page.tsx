"use client";

import { Printer } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { ConditionNoteBadges } from "@/components/condition-note-badges";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, getPublicInvoice } from "@/lib/api";
import type { PublicInvoiceDetail } from "@/lib/types";

const DEFAULT_SHOP_NAME = "Nurain Motorcycle Meter Service Center";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

export default function PublicInvoicePage() {
  const params = useParams<{ token: string }>();
  const [invoice, setInvoice] = useState<PublicInvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPublicInvoice(params.token)
      .then(setInvoice)
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "Failed to load this invoice.");
      });
  }, [params.token]);

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center p-6 text-center">
        <div>
          <h1 className="text-lg font-semibold">Invoice not found</h1>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6 print:p-0">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold">{invoice.shop_name || DEFAULT_SHOP_NAME}</h1>
          <p className="text-sm text-muted-foreground">Invoice receipt</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
          <Printer /> Print
        </Button>
      </div>

      <div className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-base font-semibold">{invoice.invoice_no}</p>
            <p className="text-sm text-muted-foreground">{invoice.created_date}</p>
          </div>
          <InvoiceStatusBadge status={invoice.status} />
        </div>
        <div className="mt-3 border-t pt-3 text-sm">
          <p className="font-medium">{invoice.customer_name}</p>
          <p className="text-muted-foreground">{invoice.customer_phone}</p>
        </div>
      </div>

      {invoice.service_lines.length > 0 && (
        <Section title="Services">
          <div className="rounded-lg border max-w-2xl">
            <Table className="max-full flex flex-col">
              <TableHeader className="w-full">
                <TableRow className="w-full flex justify-between">
                  <TableHead className="w-3/12 py-2.5" >Service</TableHead>
                  <TableHead className="flex-1 py-2.5">Meter</TableHead>
                  <TableHead className="w-2/12 text-right py-2.5">Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="flex flex-col w-full">
                {invoice.service_lines.map((line) => {
                  const entry = line.meter_entry_detail;
                  return (
                    <TableRow key={line.id} className="max-w-2xl">
                      <TableCell className="w-2/12 font-medium">{line.service_name}</TableCell>
                      <TableCell className="flex-1 text-muted-foreground">
                        {entry ? (
                          <div className="space-y-1">
                            <p>
                              {entry.meter_brand} {entry.meter_model} ({entry.meter_cc}cc)
                              {entry.previous_km != null && entry.current_km != null && (
                                <> · {entry.previous_km} → {entry.current_km} km</>
                              )}
                            </p>
                            {/* <ConditionNoteBadges conditions={entry.condition_note} /> */}
                            <p>Date: {new Date(entry.service_date).toLocaleDateString("en-GB")} </p>
                          </div>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="w-2/12 text-right">
                        ৳{line.line_total}
                        {Number(line.product_price) > 0 && (
                          <p className="text-xs text-muted-foreground">
                            (charge ৳{line.price_charged} + part ৳{line.product_price})
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Section>
      )}

      {invoice.product_lines.length > 0 && (
        <Section title="Products">
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.product_lines.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">{line.product_name}</TableCell>
                    <TableCell className="text-right">{line.quantity}</TableCell>
                    <TableCell className="text-right">৳{line.price_charged}</TableCell>
                    <TableCell className="text-right">৳{line.line_total}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Section>
      )}

      {invoice.payments.length > 0 && (
        <Section title="Payments">
          <div className="rounded-lg border max-w-2xl">
            <Table className="w-full flex flex-col">
              <TableHeader className="w-full flex flex-col">
                <TableRow className="w-full flex justify-between items-cente">
                  <TableHead className="w-2/12 py-2.5">Date</TableHead>
                  <TableHead className="flex-1 py-2.5">Method</TableHead>
                  <TableHead className="text-right w-2/12 py-2.5">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.payments.map((payment) => (
                  <TableRow key={payment.id} className="flex justify-between items-center max-w-2xl">
                    <TableCell className="text-muted-foreground w-2/12">
                      {new Date(payment.payment_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground flex-1 whitespace-normal break-words">{payment.payment_method} - <p>Note: {payment.note}</p> </TableCell>
                    <TableCell className="text-right w-2/12">৳{payment.amount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Section>
      )}

      <div className="rounded-lg border p-4">
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>৳{(Number(invoice.total_amount) + Number(invoice.discount_amount)).toFixed(2)}</dd>
          </div>
          {Number(invoice.discount_amount) > 0 && (
            <div className="flex items-center justify-between text-destructive">
              <dt>Discount{invoice.discount_note ? ` — ${invoice.discount_note}` : ""}</dt>
              <dd>−৳{invoice.discount_amount}</dd>
            </div>
          )}
          {Number(invoice.waived_amount) > 0 && (
            <div className="flex items-center justify-between rounded-md bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-400">
              <dt className="font-medium">Waived{invoice.waived_note ? ` — ${invoice.waived_note}` : ""}</dt>
              <dd className="font-medium">−৳{invoice.waived_amount}</dd>
            </div>
          )}
          <div className="flex items-center justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>৳{invoice.total_amount}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted-foreground">Paid</dt>
            <dd>৳{invoice.paid_amount}</dd>
          </div>
          <div className="flex items-center justify-between border-t pt-2 text-base font-semibold">
            <dt>Due Amount</dt>
            <dd>৳{invoice.due_amount}</dd>
          </div>
        </dl>
      </div>

      <div className="space-y-1 text-center">
        <p className="text-xs text-muted-foreground">Thank you for your business.</p>
        <p className="text-xs text-muted-foreground">{invoice.invoice_footer_text || "Development by Wahed Nur"}</p>
      </div>
    </main>
  );
}
