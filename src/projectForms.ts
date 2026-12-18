export type RecruitmentConfig={capacity:number;recruitment_open:boolean}
export function sameConfig(a:RecruitmentConfig,b:RecruitmentConfig){
 return a.capacity===b.capacity&&a.recruitment_open===b.recruitment_open
}
// A successful membership action must not discard a separate configuration draft.
export function reconcileConfig(draft:RecruitmentConfig,baseline:RecruitmentConfig,received:RecruitmentConfig,saveConfiguration:boolean){
 return {...(saveConfiguration||sameConfig(draft,baseline)?received:draft)}
}
