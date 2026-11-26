import { FarmingSystem, PriceTrend, QualityGrade } from '@prisma/client';
import { prisma } from '../src/config/prisma';

export const SEED_STATES: Array<{
    code: string;
    nameAr: string;
    nameEn: string;
    farmingSystem: FarmingSystem;
    descriptionAr: string;
}> = [
    {
        code: 'gedaref',
        nameAr: 'ولاية القضارف',
        nameEn: 'Gedaref State',
        farmingSystem: 'RAINFED',
        descriptionAr:
            'سلة غلال السودان للزراعة المطرية بالآليات — معروفة بإنتاج عيش الفتريتة والسمسم والدخن والفول السوداني.',
    },
    {
        code: 'gezira',
        nameAr: 'ولاية الجزيرة',
        nameEn: 'Al-Gezira State',
        farmingSystem: 'IRRIGATED',
        descriptionAr:
            'قلب الزراعة المروية وحواشات مشروع الجزيرة — معروفة بإنتاج القمح، البصل، الطماطم، الفول المصري، والذرة.',
    },
];

export const SEED_PRICES: Array<{
    stateCode: string;
    marketName: string;
    cropName: string;
    unit: string;
    minPrice: number;
    maxPrice: number;
    avgPrice: number;
    trend: PriceTrend;
}> = [
    {
        stateCode: 'gedaref',
        marketName: 'سوق محاصيل القضارف',
        cropName: 'الذرة (فتريتة)',
        unit: 'جوال (90 كجم)',
        minPrice: 125000,
        maxPrice: 145000,
        avgPrice: 135000,
        trend: 'UP',
    },
    {
        stateCode: 'gedaref',
        marketName: 'سوق محاصيل القضارف',
        cropName: 'السمسم الأبيض',
        unit: 'قنطار (45 كجم)',
        minPrice: 180000,
        maxPrice: 210000,
        avgPrice: 195000,
        trend: 'STABLE',
    },
    {
        stateCode: 'gedaref',
        marketName: 'سوق محاصيل القضارف',
        cropName: 'الفول السوداني',
        unit: 'جوال',
        minPrice: 95000,
        maxPrice: 115000,
        avgPrice: 105000,
        trend: 'UP',
    },
    {
        stateCode: 'gezira',
        marketName: 'سوق ود مدني المركزي',
        cropName: 'القمح',
        unit: 'جوال (100 كجم)',
        minPrice: 190000,
        maxPrice: 220000,
        avgPrice: 205000,
        trend: 'UP',
    },
    {
        stateCode: 'gezira',
        marketName: 'سوق الحصاحيصا',
        cropName: 'البصل الأحمر',
        unit: 'جوال',
        minPrice: 110000,
        maxPrice: 135000,
        avgPrice: 122000,
        trend: 'STABLE',
    },
    {
        stateCode: 'gezira',
        marketName: 'سوق ود مدني المركزي',
        cropName: 'الطماطم',
        unit: 'صفيحة / قفص',
        minPrice: 28000,
        maxPrice: 38000,
        avgPrice: 33000,
        trend: 'DOWN',
    },
    {
        stateCode: 'gezira',
        marketName: 'سوق المناقل',
        cropName: 'الفول المصري',
        unit: 'جوال (90 كجم)',
        minPrice: 240000,
        maxPrice: 270000,
        avgPrice: 255000,
        trend: 'UP',
    },
];

export const SEED_LISTINGS: Array<{
    stateCode: string;
    locality: string;
    farmerName: string;
    farmerPhone: string;
    cropName: string;
    quantity: number;
    unit: string;
    askingPrice: number;
    qualityGrade: QualityGrade;
    isPerishableUrgent: boolean;
    harvestDate: string;
    notes?: string;
}> = [
    {
        stateCode: 'gedaref',
        locality: 'محلية الفشقة',
        farmerName: 'الشيخ بابكر محمد',
        farmerPhone: '0912000101',
        cropName: 'الذرة (فتريتة)',
        quantity: 120,
        unit: 'جوال (90 كجم)',
        askingPrice: 132000,
        qualityGrade: 'A',
        isPerishableUrgent: false,
        harvestDate: '2026-11-18',
        notes: 'عيش فتريتة نضيف ومغربل وجاهز للشيل طوالي من المشروع، نفضّل تاجر بعربيتو.',
    },
    {
        stateCode: 'gedaref',
        locality: 'محلية الفاو',
        farmerName: 'علي حسن الأمين',
        farmerPhone: '0912000102',
        cropName: 'السمسم الأبيض',
        quantity: 65,
        unit: 'قنطار (45 كجم)',
        askingPrice: 192000,
        qualityGrade: 'A',
        isPerishableUrgent: false,
        harvestDate: '2026-11-15',
        notes: 'سمسم أبيض نقاوة درجة أولى ومخزّن بعيد من الرطوبة.',
    },
    {
        stateCode: 'gezira',
        locality: 'محلية الحصاحيصا',
        farmerName: 'عثمان الطيب إبراهيم',
        farmerPhone: '0912000201',
        cropName: 'الطماطم',
        quantity: 80,
        unit: 'صفيحة / قفص',
        askingPrice: 30000,
        qualityGrade: 'A',
        isPerishableUrgent: true,
        harvestDate: '2026-11-25',
        notes: 'لقيط الليلة طازج — دايرين شراي مستعجل خلال 24 ساعة قبال ما يتأثر بالحر.',
    },
    {
        stateCode: 'gezira',
        locality: 'محلية المناقل',
        farmerName: 'إبراهيم الصادق دفع الله',
        farmerPhone: '0912000202',
        cropName: 'البصل الأحمر',
        quantity: 95,
        unit: 'جوال',
        askingPrice: 120000,
        qualityGrade: 'A',
        isPerishableUrgent: true,
        harvestDate: '2026-11-22',
        notes: 'بصل أحمر مفروز في جوالات خيش مهوّية، جاهز للترحيل طوالي.',
    },
    {
        stateCode: 'gezira',
        locality: 'محلية ود مدني الكبرى',
        farmerName: 'عبد الله النور',
        farmerPhone: '0912000203',
        cropName: 'الفول المصري',
        quantity: 40,
        unit: 'جوال (90 كجم)',
        askingPrice: 250000,
        qualityGrade: 'A',
        isPerishableUrgent: false,
        harvestDate: '2026-11-20',
        notes: 'إنتاج حواشة مروية، حبة كبيرة ونضيفة خالية من السوسة.',
    },
];

export const SEED_GUIDES = [
    {
        stateCode: 'gedaref',
        cropName: 'الذرة (فتريتة)',
        seasonType: 'الخريف (زراعة مطرية بالآليات)',
        plantingWindow: 'نص يوليو — نص أغسطس',
        harvestWindow: 'نوفمبر — يناير',
        irrigationSchedule: 'شغّال على أمطار الخريف (400–600 ملم) مع حراثة بدري بالدسك عشان الأرض تمسك الرطوبة.',
        nutritionTips: 'ازرع تقاوي محسّنة بتقاوم البودا والعطش (زي ود أحمد وأرفع قدمك) مع جرعة يوريا وقت الإنبات.',
        commonPests: 'هموش الذرة، العنتد، طير الزرزور، وحشيشة البودا.',
        preventionSteps: 'ازرع في زمن واحد مع جيرانك عشان تقلل هجوم الهموش، واصلع البودا قبال الإزهار وخزّن في جوالات نضيفة.',
        soilType: 'طينية ثقيلة متشققة — بادوبة (100% Cl في الفشقة ووسط القضارف)',
        soilManagementTips: 'واطة البادوبة في الفشقة ووسط القضارف بتمسك موية المطر كويس شديد؛ احرث بالدسك السطحي بعد أول مطرة عشان تكسر القشرة وتقفل الشقوق وما تحرث تقيل في الطين اللزج.',
    },
    {
        stateCode: 'gedaref',
        cropName: 'السمسم الأبيض',
        seasonType: 'الخريف (زراعة مطرية)',
        plantingWindow: 'يوليو — أول أغسطس',
        harvestWindow: 'أكتوبر — نوفمبر (قبال الكعكول يفتح)',
        irrigationSchedule: 'بيستحمل العطش نسبياً؛ لكن داير تصريف كويس للموية الزايدة عشان الجذور ما تعفّن.',
        nutritionTips: 'سوبر فوسفات خفيف قبال الرمي مع كديب ونضافة الحشائش في أول 30 يوم عشان يفرّع كويس.',
        commonPests: 'ذبابة السمسم، الكوامة، وحشرة البق.',
        preventionSteps: 'اقطع بدري أول ما الورق التحت يصفر ووقّف الحزم في «حِلّة» لحدي ما تنشف عشان تقلل الفرط.',
        soilType: 'طينية ثقيلة في الفاو والقريشة (100% Cl) وطينية طميية في البطانة (31% ClLo)',
        soilManagementTips: 'لأنو واطة الفاو طينية تقيلة بطيئة الصرف، افتح مجاري سطحية خفيفة تصرّف موية المطر الغزيرة طوالي لأنو جذور السمسم حساسة للغرق في أول 3 أسابيع.',
    },
    {
        stateCode: 'gezira',
        cropName: 'الفول المصري',
        seasonType: 'العروة الشتوية (مروي)',
        plantingWindow: 'أواخر أكتوبر — نص نوفمبر',
        harvestWindow: 'فبراير — مارس',
        irrigationSchedule: 'من 7 لـ 9 ريات خفيفة ومنتظمة (كل 10–14 يوم)؛ أوعك تعطّشو وقت النوارة وملي القرون.',
        nutritionTips: 'سوبر فوسفات قبال الزراعة + رش «مثبّت النوارة» (بورون وكالسيوم) مع أول تزهير عشان الزهر ما يقع.',
        commonPests: 'العسلة (المنّ)، الذبابة البيضاء، دودة القرون، والبياض الدقيقي.',
        preventionSteps: 'فتّش الحواشة كل أسبوع، ما تغرّق السراب بالموية، ورش الصباح بدري قبال السخانة.',
        soilType: 'طينية ثقيلة في مدني الكبرى وجنوب الجزيرة (100% Cl)',
        soilManagementTips: 'طين الجزيرة التقيل بيمسك الموية طويل؛ ازرع الفول المصري فوق «سراب» عالية وصرّف الموية الزايدة من الحواشة خلال 24 ساعة عشان تحمي العقد البكتيرية في الجذور.',
    },
    {
        stateCode: 'gezira',
        cropName: 'القمح',
        seasonType: 'العروة الشتوية (مروي)',
        plantingWindow: 'شهر نوفمبر (أحسن زمن عشان يلحق البرد)',
        harvestWindow: 'مارس — أول أبريل',
        irrigationSchedule: '6 لـ 8 ريات منتظمة، وأهمها رية التفريع (بعد 21 يوم) ورية طرد السنابل وملي الحبة.',
        nutritionTips: 'أدي سماد الداب مع الزراعة، وقسّم اليوريا على دفعتين في الرية التانية والرابعة.',
        commonPests: 'حشرة المنّ، الصدأ، وحشائش القمح.',
        preventionSteps: 'التزم بالزراعة في نوفمبر وازرع تقاوي معتمدة بتستحمل السخانة زي إمام وبوهين.',
        soilType: 'طينية ثقيلة غالبة في المناقل (88% Cl، 9% SaClLo، 3% ClLo)',
        soilManagementTips: 'واطة المناقل طينية تقيلة؛ نعّم الأرض بالتزحيف الكويس وما تغرّق الحواشة في الرية الأولى عشان ما تتكوّن قشرة قاسية تكتم إنبات القمح.',
    },
    {
        stateCode: 'gezira',
        cropName: 'الطماطم',
        seasonType: 'العروة الشتوية (مروي)',
        plantingWindow: 'سبتمبر — نوفمبر (شتل بعد 30 يوم في المشتل)',
        harvestWindow: 'ديسمبر — مارس (لقيط كل 4 أيام)',
        irrigationSchedule: 'موية منتظمة كل 5–7 أيام بدون عطش وتغريق مفاجئ عشان الثمر ما يتشقق.',
        nutritionTips: 'تغذية متوازنة بالكالسيوم والبوتاسيوم + رش مثبّت النوارة لما النهار يسخّن.',
        commonPests: 'التوتا أبسلوتا (حافرة ورق الطماطم)، والذبابة البيضاء البتجيب كرمشة الورق.',
        preventionSteps: 'ركّب المصائد الفرمونية، القُط الطماطم بدري في أول التلوين، ونزّل المحصول طوالي كعرض «مستعجل قبل التلف».',
        soilType: 'خليط طيني وطميي ورملية خفيفة في الحصاحيصا (63% Cl، 20% ClLo، 17% SaClLo)',
        soilManagementTips: 'أراضي الجريرة والجيوب الرملية الطميية (37% ClLo وSaClLo) في الحصاحيصا وشرق الجزيرة والكاملين ممتازة للطماطم لجودة تهويتها وتصريفها، مع الزراعة على مصاطب عريضة.',
    },
];

export async function seedDatabase() {
    console.log('🌱 Starting database seed...');

    for (const state of SEED_STATES) {
        await prisma.state.upsert({
            where: { code: state.code },
            update: {
                nameAr: state.nameAr,
                nameEn: state.nameEn,
                farmingSystem: state.farmingSystem,
                descriptionAr: state.descriptionAr,
            },
            create: state,
        });
    }
    console.log(`✔ Seeded ${SEED_STATES.length} states`);

    for (const price of SEED_PRICES) {
        await prisma.marketPrice.upsert({
            where: {
                stateCode_cropName: {
                    stateCode: price.stateCode,
                    cropName: price.cropName,
                },
            },
            update: {
                marketName: price.marketName,
                unit: price.unit,
                minPrice: price.minPrice,
                maxPrice: price.maxPrice,
                avgPrice: price.avgPrice,
                trend: price.trend,
                isDemoData: true,
            },
            create: {
                ...price,
                isDemoData: true,
            },
        });
    }
    console.log(`✔ Seeded ${SEED_PRICES.length} market prices`);

    for (const listing of SEED_LISTINGS) {
        const existing = await prisma.cropListing.findFirst({
            where: {
                stateCode: listing.stateCode,
                farmerPhone: listing.farmerPhone,
                cropName: listing.cropName,
                harvestDate: listing.harvestDate,
            },
        });

        if (existing) {
            await prisma.cropListing.update({
                where: { id: existing.id },
                data: listing,
            });
        } else {
            await prisma.cropListing.create({
                data: listing,
            });
        }
    }
    console.log(`✔ Seeded ${SEED_LISTINGS.length} crop listings`);

    for (const guide of SEED_GUIDES) {
        await prisma.seasonalGuide.upsert({
            where: {
                stateCode_cropName: {
                    stateCode: guide.stateCode,
                    cropName: guide.cropName,
                },
            },
            update: {
                seasonType: guide.seasonType,
                plantingWindow: guide.plantingWindow,
                harvestWindow: guide.harvestWindow,
                irrigationSchedule: guide.irrigationSchedule,
                nutritionTips: guide.nutritionTips,
                commonPests: guide.commonPests,
                preventionSteps: guide.preventionSteps,
                soilType: guide.soilType,
                soilManagementTips: guide.soilManagementTips,
            },
            create: guide,
        });
    }
    console.log(`✔ Seeded ${SEED_GUIDES.length} seasonal guides`);

    console.log('🎉 Database seeded successfully!');
}

if (require.main === module) {
    seedDatabase()
        .catch((error) => {
            console.error('❌ Failed to seed database:', error);
            process.exitCode = 1;
        })
        .finally(async () => {
            await prisma.$disconnect();
        });
}
