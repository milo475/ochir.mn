import { apartment, apartment2 } from "./apartment";
import { apprentice, apprentice2 } from "./apprentice";
import { broker, broker2 } from "./broker";
import { change, change2 } from "./change";
import { clinic, clinic2, clinic3 } from "./clinic";
import { divorce } from "./divorce";
import { divorce2 } from "./divorce2";
import { employment, employment2 } from "./employment";
import { franchise, franchise2 } from "./franchise";
import { freeuse } from "./freeuse";
import { freeuse2 } from "./freeuse2";
import { goods, goods2, goods3 } from "./goods";
import { hire } from "./hire";
import { hire2 } from "./hire2";
import { hire3 } from "./hire3";
import { hirework } from "./hirework";
import { hoa } from "./hoa";
import { insurance, insurance2, insurance3 } from "./insurance";
import { invest, invest2, invest3 } from "./invest";
import type { CheckSample } from "./kit";
import { landright, landright2 } from "./landright";
import { leasing } from "./leasing";
import { licence, licence2, licence3 } from "./licence";
import { loan, loan2 } from "./loan";
import { mandate, mandate2 } from "./mandate";
import { marital } from "./marital";
import { material } from "./material";
import { nda, nda2 } from "./nda";
import { noncompete, noncompete2 } from "./noncompete";
import { partnership, partnership2, partnership3 } from "./partnership";
import { pawn } from "./pawn";
import { pledge } from "./pledge";
import { pledge2 } from "./pledge2";
import { property, property2 } from "./property";
import { rental } from "./rental";
import { repay } from "./repay";
import { repay2 } from "./repay2";
import { school, school2 } from "./school";
import { service, service2 } from "./service";
import { settlement, settlement2 } from "./settlement";
import { storage } from "./storage";
import { storage2 } from "./storage2";
import { supply, supply2 } from "./supply";
import { surety } from "./surety";
import { surety2 } from "./surety2";
import { telecom, telecom2 } from "./telecom";
import { tender } from "./tender";
import { tour, tour2 } from "./tour";
import { transport, transport2 } from "./transport";
import { vehicle, vehicle2 } from "./vehicle";
import { work, work2 } from "./work";

/** Багц бүрт дор хаяж нэг жишээ гэрээ */
export const SAMPLES: readonly CheckSample[] = [
  rental, goods, goods2, goods3, supply, supply2, freeuse, freeuse2,
  hire, hire2, hire3, storage, storage2, clinic, clinic2, clinic3,
  school, school2, tour, tour2, transport, transport2, broker, broker2,
  mandate, mandate2, pledge, pledge2, repay, repay2, surety, surety2,
  invest, invest2, invest3, partnership, partnership2, partnership3, franchise, franchise2,
  licence, licence2, licence3, nda, nda2, divorce, divorce2, marital,
  apprentice, apprentice2, noncompete, noncompete2, change, change2, hoa, settlement,
  settlement2, tender, apartment, apartment2, landright, landright2, property, property2,
  leasing, loan, loan2, pawn, employment, employment2, hirework, material,
  service, service2, vehicle, vehicle2, work, work2, insurance, insurance2,
  insurance3, telecom, telecom2,
];
