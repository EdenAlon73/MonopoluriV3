import { collection, doc, getDocs, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const MAX_BATCH_OPS = 450;

async function deleteRefsInChunks(refs: Array<import('firebase/firestore').DocumentReference>) {
    let batch = writeBatch(db);
    let ops = 0;
    for (const ref of refs) {
        batch.delete(ref);
        ops++;
        if (ops >= MAX_BATCH_OPS) {
            await batch.commit();
            batch = writeBatch(db);
            ops = 0;
        }
    }
    if (ops > 0) {
        await batch.commit();
    }
}

// Deletes all transactions, recurring series, and recurring exceptions —
// and optionally goals. Irreversible.
export async function deleteAllData({ includeGoals }: { includeGoals: boolean }): Promise<void> {
    const [transactionsSnapshot, recurringSnapshot, recurringExceptionsSnapshot, goalsSnapshot] = await Promise.all([
        getDocs(query(collection(db, 'transactions'))),
        getDocs(query(collection(db, 'recurringTransactions'))),
        getDocs(query(collection(db, 'recurringExceptions'))),
        includeGoals ? getDocs(query(collection(db, 'goals'))) : Promise.resolve(null),
    ]);

    await deleteRefsInChunks([
        ...transactionsSnapshot.docs.map((docSnapshot) => docSnapshot.ref),
        ...recurringSnapshot.docs.map((docSnapshot) => docSnapshot.ref),
        ...recurringExceptionsSnapshot.docs.map((docSnapshot) => docSnapshot.ref),
        ...(goalsSnapshot ? goalsSnapshot.docs.map((docSnapshot) => docSnapshot.ref) : []),
    ]);
}

// Deletes transactions in [startDate, endDate] (ISO strings, inclusive).
// Recurring occurrences get a manual-delete exception so the sync engine
// doesn't recreate them. Returns the number of transactions deleted.
export async function deleteTransactionsInRange(startDate: string, endDate: string): Promise<number> {
    const snapshot = await getDocs(query(collection(db, 'transactions')));
    const docsToDelete = snapshot.docs.filter((docSnapshot) => {
        const txDate = docSnapshot.data().date;
        return typeof txDate === 'string' && txDate >= startDate && txDate <= endDate;
    });

    if (docsToDelete.length === 0) return 0;

    let batch = writeBatch(db);
    let ops = 0;

    for (const txDoc of docsToDelete) {
        const data = txDoc.data();
        const recurrenceId = typeof data.recurrenceId === 'string' ? data.recurrenceId : '';
        const txDate = typeof data.date === 'string' ? data.date : '';
        if (recurrenceId && txDate) {
            const exceptionRef = doc(db, 'recurringExceptions', `${recurrenceId}_${txDate}_manual`);
            batch.set(exceptionRef, {
                recurrenceId,
                date: txDate,
                kind: 'manual-delete',
                createdAt: serverTimestamp(),
            }, { merge: true });
            ops++;
        }

        batch.delete(txDoc.ref);
        ops++;

        if (ops >= MAX_BATCH_OPS) {
            await batch.commit();
            batch = writeBatch(db);
            ops = 0;
        }
    }

    if (ops > 0) {
        await batch.commit();
    }

    return docsToDelete.length;
}
