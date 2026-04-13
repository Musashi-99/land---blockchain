import { prisma } from '../db/client.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Check for duplicate survey number
 */
export async function checkDuplicateSurveyNumber(surveyNumber: string): Promise<{
  isDuplicate: boolean;
  existingParcel: any;
}> {
  const existing = await prisma.landParcel.findUnique({
    where: { surveyNumber }
  });

  return {
    isDuplicate: !!existing,
    existingParcel: existing
  };
}

/**
 * Check for rapid resale (within 12 months)
 */
export async function checkRapidResale(surveyNumber: string): Promise<{
  isSuspicious: boolean;
  transferCount: number;
  period: string;
}> {
  const ONE_YEAR_AGO = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);

  const parcel = await prisma.landParcel.findUnique({ where: { surveyNumber } });
  if (!parcel) {
    return {
      isSuspicious: false,
      transferCount: 0,
      period: '12 months'
    };
  }

  const transferCount = await prisma.ownershipTransfer.count({
    where: {
      landParcelId: parcel.id,
      createdAt: { gt: ONE_YEAR_AGO }
    }
  });

  return {
    isSuspicious: transferCount >= 2,
    transferCount,
    period: '12 months'
  };
}

/**
 * Check geo-overlap (simplified - full PostGIS in production)
 */
export async function checkGeoOverlap(
  newPolygon: any, 
  district: string
): Promise<{
  hasOverlap: boolean;
  overlappingParcels: string[];
}> {
  // Simplified check - in production use PostGIS ST_Intersects
  // This is a placeholder for the full implementation
  return {
    hasOverlap: false,
    overlappingParcels: []
  };
}

/**
 * Run all fraud checks on new registration
 */
export async function runFraudChecks(params: {
  surveyNumber: string;
  district: string;
  newOwnerId?: string;
}): Promise<{
  passed: boolean;
  alerts: Array<{ type: string; severity: string; message: string }>;
}> {
  const alerts: Array<{ type: string; severity: string; message: string }> = [];

  // Check 1: Duplicate survey number
  const duplicate = await checkDuplicateSurveyNumber(params.surveyNumber);
  if (duplicate.isDuplicate) {
    alerts.push({
      type: 'DUPLICATE_SURVEY',
      severity: 'CRITICAL',
      message: `Survey number ${params.surveyNumber} already registered`
    });
  }

  // Check 2: Rapid resale
  const rapidResale = await checkRapidResale(params.surveyNumber);
  if (rapidResale.isSuspicious) {
    alerts.push({
      type: 'RAPID_RESALE',
      severity: 'HIGH',
      message: `${rapidResale.transferCount} transfers in ${rapidResale.period}`
    });
  }

  // Create alerts in database
  for (const alert of alerts) {
    await prisma.fraudAlert.create({
      data: {
        landParcelId: duplicate.existingParcel?.id,
        alertType: alert.type,
        severity: alert.severity as any,
        description: alert.message
      }
    });
  }

  return {
    passed: alerts.filter(a => a.severity === 'CRITICAL').length === 0,
    alerts
  };
}

/**
 * Resolve fraud alert
 */
export async function resolveAlert(
  alertId: string, 
  resolvedById: string
): Promise<{ success: boolean }> {
  const alert = await prisma.fraudAlert.findUnique({
    where: { id: alertId }
  });

  if (!alert) {
    throw new AppError('Alert not found', 404);
  }

  await prisma.fraudAlert.update({
    where: { id: alertId },
    data: {
      isResolved: true,
      resolvedById,
      resolvedAt: new Date()
    }
  });

  return { success: true };
}