import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { DashboardDto } from './dashboard.dto.js';

type RankRow = { id: string | number; name: string; count: string };
type SessionRow = {
  id: string | number;
  setupId: string | number;
  name: string;
  range: string;
  shootingAt: Date;
  value: string;
};
type CaliberRow = { id: string | number; name: string; quantity: string };
type MonthlyRow = CaliberRow & { month: string; sessions: string };
type StockRow = CaliberRow & {
  ammunition: string;
  boxQuantity: string;
  boxPackaging: number;
  quantityOutOfBox: string;
};

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(ShootingPractice)
    private readonly practices: Repository<ShootingPractice>,
  ) {}

  async getDashboard(
    userSub: string,
    period: string,
    timezone: string,
  ): Promise<DashboardDto> {
    if (!userSub) throw new UnauthorizedException();
    if (
      typeof period !== 'string' ||
      !['3', '6', '12', 'all'].includes(period)
    ) {
      throw new BadRequestException('Periode invalide');
    }
    if (typeof timezone !== 'string' || timezone.length > 80)
      throw new BadRequestException('Fuseau invalide');
    let parts: Intl.DateTimeFormatPart[];
    try {
      parts = new Intl.DateTimeFormat('en', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
      }).formatToParts(new Date());
    } catch {
      throw new BadRequestException('Fuseau invalide');
    }
    const year = Number(parts.find((part) => part.type === 'year')?.value);
    const month = Number(parts.find((part) => part.type === 'month')?.value);
    const end = new Date(Date.UTC(year, month, 1));
    const start =
      period === 'all'
        ? null
        : new Date(Date.UTC(year, month - Number(period), 1));
    const dateString = (date: Date) => date.toISOString().slice(0, 10);
    const params = [
      userSub,
      start ? dateString(start) : null,
      dateString(end),
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      timezone,
    ];
    const localDate = `(p."shootingAt" AT TIME ZONE $4 AT TIME ZONE $5)`;
    const base = `
      FROM shooting_practice p
      JOIN user_setup s ON s.id = p."userSetupId" AND s."deletedAt" IS NULL AND s."userSubId" = $1
      JOIN ammunition a ON a.id = p."ammunitionId"
      LEFT JOIN caliber c ON c.id = a."caliberId"
      JOIN factory f ON f.id = a."factoryId"
      JOIN weapon w ON w.id = s."weaponId"
      JOIN factory wf ON wf.id = w."factoryId"
      LEFT JOIN optic o ON o.id = s."opticId"
      WHERE p."userSubId" = $1 AND p."deletedAt" IS NULL
        AND ($2::timestamp IS NULL OR ${localDate} >= $2::timestamp)
        AND ${localDate} < $3::timestamp`;
    const ammoName = `concat_ws('/', NULLIF(c.name, ''), concat_ws('-', f.name, a.name))`;
    const setupName = `concat_ws(' / ', wf.name, w.name, o.name)`;
    return this.practices.manager.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const query = <T>(
          sql: string,
          values: unknown[] = params,
        ): Promise<T[]> => manager.query(sql, values) as Promise<T[]>;
        const best = (field: 'standardDeviation' | 'spread') =>
          query<SessionRow>(`SELECT p.id, s.id AS "setupId", ${ammoName} AS name, p.range,
        p."shootingAt", p."${field}" AS value ${base} AND p."${field}" > 0
        ORDER BY p."${field}" ASC, p."shootingAt" DESC, p.id DESC LIMIT 3`);

        const ammunition =
          await query<RankRow>(`SELECT a.id, ${ammoName} AS name, SUM(p."numberOfShots"::bigint) AS count ${base}
        GROUP BY a.id, f.name, c.name ORDER BY count DESC, name ASC, a.id ASC LIMIT 3`);
        const setups =
          await query<RankRow>(`SELECT s.id, ${setupName} AS name, COUNT(*) AS count ${base}
        GROUP BY s.id, wf.name, w.name, o.name ORDER BY count DESC, name ASC, s.id ASC LIMIT 3`);
        const ranges =
          await query<RankRow>(`SELECT 0 AS id, p.range AS name, COUNT(*) AS count ${base}
        GROUP BY p.range ORDER BY count DESC, name ASC LIMIT 3`);
        const standardDeviations = await best('standardDeviation');
        const spreads = await best('spread');
        const monthly =
          await query<MonthlyRow>(`SELECT to_char(${localDate}, 'YYYY-MM') AS month,
        COALESCE(c.id, 0) AS id, COALESCE(c.name, '') AS name,
        COUNT(*) AS sessions, SUM(p."numberOfShots") AS quantity ${base}
        GROUP BY month, c.id, c.name ORDER BY month, name, id`);
        const stock = await query<StockRow>(
          `SELECT COALESCE(c.id, 0) AS id, COALESCE(c.name, '') AS name,
        concat_ws('/', f.name, a.name) AS ammunition,
        st."boxPackaging", SUM(st."boxQuantity"::bigint) AS "boxQuantity",
        SUM(st."quantityOutOfBox"::bigint) AS "quantityOutOfBox",
        SUM(st."boxQuantity"::bigint * st."boxPackaging" + st."quantityOutOfBox") AS quantity
        FROM ammunition_stock st
        JOIN ammunition a ON a.id = st."ammunitionId"
        LEFT JOIN caliber c ON c.id = a."caliberId"
        LEFT JOIN factory f ON f.id = a."factoryId"
        WHERE st."userSubId" = $1 AND st."deletedAt" IS NULL
        GROUP BY c.id, c.name, f.name, a.name, st."boxPackaging"
        ORDER BY name, id, ammunition, st."boxPackaging"`,
          [userSub],
        );

        const monthStart =
          start ??
          (monthly.length
            ? new Date(`${monthly[0]!.month}-01T00:00:00Z`)
            : end);
        const calibers = new Map<number, string>();
        for (const row of monthly) calibers.set(Number(row.id), row.name);
        const months: DashboardDto['months'] = [];
        for (
          const date = new Date(monthStart);
          date < end;
          date.setUTCMonth(date.getUTCMonth() + 1)
        ) {
          const key = date.toISOString().slice(0, 7);
          const entries = monthly.filter((row) => row.month === key);
          months.push({
            month: key,
            sessions: entries.reduce(
              (sum, row) => sum + Number(row.sessions),
              0,
            ),
            calibers: Array.from(calibers, ([id, name]) => ({
              id,
              name,
              quantity: Number(
                entries.find((entry) => Number(entry.id) === id)?.quantity ?? 0,
              ),
            })),
          });
        }
        const ranks = (rows: RankRow[]) =>
          rows.map((row) => ({
            ...row,
            id: Number(row.id),
            count: Number(row.count),
          }));
        const sessions = (rows: SessionRow[]) =>
          rows.map((row) => ({
            ...row,
            id: Number(row.id),
            setupId: Number(row.setupId),
            value: Number(row.value),
          }));
        const stockByCaliber = new Map<number, DashboardDto['stock'][number]>();
        for (const row of stock) {
          const id = Number(row.id);
          let caliber = stockByCaliber.get(id);
          if (!caliber) {
            caliber = { id, name: row.name, quantity: 0, details: [] };
            stockByCaliber.set(id, caliber);
          }
          const quantity = Number(row.quantity);
          caliber.quantity += quantity;
          let detail = caliber.details[caliber.details.length - 1];
          if (!detail || detail.name !== row.ammunition) {
            detail = { name: row.ammunition, quantity: 0, packagings: [] };
            caliber.details.push(detail);
          }
          detail.quantity += quantity;
          detail.packagings.push({
            boxQuantity: Number(row.boxQuantity),
            boxPackaging: row.boxPackaging,
            quantityOutOfBox: Number(row.quantityOutOfBox),
          });
        }
        return {
          ammunition: ranks(ammunition),
          setups: ranks(setups),
          ranges: ranks(ranges),
          standardDeviations: sessions(standardDeviations),
          spreads: sessions(spreads),
          months,
          stock: Array.from(stockByCaliber.values()),
        };
      },
    );
  }
}
