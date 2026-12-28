begin;
do $catalog$
declare
  publisher constant uuid := '90000000-0000-0000-0000-000000000001';
  r jsonb;
  a uuid;
  rev uuid;
  dataset boolean;
begin
  for r in select value from jsonb_array_elements($pins$
[
 {
  "name": "act_aloha_sim_transfer_cube_human",
  "title": "ACT ALOHA transfer cube · human",
  "slug": "huggingface-lerobot-act-aloha-sim-transfer-cube-human",
  "url": "https://huggingface.co/lerobot/act_aloha_sim_transfer_cube_human",
  "pin": "27aff44aa5fdde6442ecfbb38cfa41d6a8edbd4f",
  "path": "config.json",
  "size": 1266,
  "sha256": "e4433428c1422c5a52049ade233d7d5e179545e6f0dfa7c381de88a047bf3e69",
  "license": "apache-2.0",
  "summary": "ACT policy. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "act_aloha_sim_insertion_human",
  "title": "ACT ALOHA insertion · human",
  "slug": "huggingface-lerobot-act-aloha-sim-insertion-human",
  "url": "https://huggingface.co/lerobot/act_aloha_sim_insertion_human",
  "pin": "e133f1d5f02dac41ee9611fe089b46948aabb23f",
  "path": "config.json",
  "size": 1266,
  "sha256": "e4433428c1422c5a52049ade233d7d5e179545e6f0dfa7c381de88a047bf3e69",
  "license": "apache-2.0",
  "summary": "ACT policy. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "so101_sim_blue_cube_act",
  "title": "ACT SO-101 blue cube simulation",
  "slug": "huggingface-lerobot-so101-sim-blue-cube-act",
  "url": "https://huggingface.co/lerobot/so101_sim_blue_cube_act",
  "pin": "70994b065a496ac5ce895daeb2b286a50ceaafe4",
  "path": "config.json",
  "size": 1819,
  "sha256": "c007afaca083209e3b3653f9c03082dfec3f6d9a112abb4e52cb6499c1d41ce1",
  "license": "",
  "summary": "ACT policy. State [6], action [6]. Image keys: front, wrist. Check the processor mapping before using this revision."
 },
 {
  "name": "diffusion_pusht",
  "title": "Diffusion PushT · image",
  "slug": "huggingface-lerobot-diffusion-pusht",
  "url": "https://huggingface.co/lerobot/diffusion_pusht",
  "pin": "046fc281b07dcb97b191aaf3d48b457347f3dabe",
  "path": "config.json",
  "size": 1633,
  "sha256": "e6f65a1855a6b9342312f82c0d6727a68c1e7e474511c570c00007b0268c57ba",
  "license": "apache-2.0",
  "summary": "DIFFUSION policy. State [2], action [2]. Image keys: observation.image. Check the processor mapping before using this revision."
 },
 {
  "name": "diffusion_pusht_keypoints",
  "title": "Diffusion PushT · keypoints",
  "slug": "huggingface-lerobot-diffusion-pusht-keypoints",
  "url": "https://huggingface.co/lerobot/diffusion_pusht_keypoints",
  "pin": "fb2cd6fca7ed06eddcc818d379495b4e558575fd",
  "path": "config.json",
  "size": 1638,
  "sha256": "0958ab1133cd5da9c7653364363999b4596c7efde32e85e57093f1b0534c5aa8",
  "license": "apache-2.0",
  "summary": "DIFFUSION policy. State [2], action [2]. Requires observation.environment_state [16] instead of pixels. Check the processor mapping before using this revision."
 },
 {
  "name": "vqbet_pusht",
  "title": "VQ-BeT PushT",
  "slug": "huggingface-lerobot-vqbet-pusht",
  "url": "https://huggingface.co/lerobot/vqbet_pusht",
  "pin": "7ce0176df21f24097fec4f1d3ffbb95573eaffc3",
  "path": "config.json",
  "size": 1599,
  "sha256": "3c3b458997f04f94f8df6cbac15937c69f64a534c9c54a28b55261ead6cb8585",
  "license": "apache-2.0",
  "summary": "VQBET policy. State [2], action [2]. Image keys: observation.image. Check the processor mapping before using this revision."
 },
 {
  "name": "smolvla_metaworld",
  "title": "SmolVLA MetaWorld",
  "slug": "huggingface-lerobot-smolvla-metaworld",
  "url": "https://huggingface.co/lerobot/smolvla_metaworld",
  "pin": "8d82bdf3487776404e5e863f585c9d5210b96d14",
  "path": "config.json",
  "size": 2129,
  "sha256": "e6cb7a587d91dd953b4d67d5debed0ca7449450c32453fe141b537404cb2d016",
  "license": "apache-2.0",
  "summary": "SMOLVLA policy. State [4], action [4]. Image keys: camera1. Check the processor mapping before using this revision."
 },
 {
  "name": "smolvla_libero_plus",
  "title": "SmolVLA LIBERO Plus",
  "slug": "huggingface-lerobot-smolvla-libero-plus",
  "url": "https://huggingface.co/lerobot/smolvla_libero_plus",
  "pin": "bb424c8a430f483a7e9aafb24a1a47f5c951eae5",
  "path": "config.json",
  "size": 2680,
  "sha256": "115fd566c7c30af3e0339b16d0ff39d4daca51a5ba28fec4d4fb874ac4d1b6d5",
  "license": "apache-2.0",
  "summary": "SMOLVLA policy. State [8], action [7]. Image keys: camera1, camera2, empty_camera_0, empty_camera_1. Check the processor mapping before using this revision."
 },
 {
  "name": "xvla-libero",
  "title": "XVLA LIBERO",
  "slug": "huggingface-lerobot-xvla-libero",
  "url": "https://huggingface.co/lerobot/xvla-libero",
  "pin": "8e6aeef01f634f5d3b5be4340328f19cc2c25a65",
  "path": "config.json",
  "size": 9307,
  "sha256": "2fb7f30bf3892e882997e77af2defdbc29d3c29981c3c4a563820a0178fe0816",
  "license": "apache-2.0",
  "summary": "XVLA policy. State [9], action [20]. Image keys: image, image2, empty_camera_0. Check the processor mapping before using this revision."
 },
 {
  "name": "pi05_libero_finetuned_v044",
  "title": "Pi0.5 LIBERO fine-tune v044",
  "slug": "huggingface-lerobot-pi05-libero-finetuned-v044",
  "url": "https://huggingface.co/lerobot/pi05_libero_finetuned_v044",
  "pin": "7152f13e34c6c115d808aea0e5d08aca74eac14b",
  "path": "config.json",
  "size": 2170,
  "sha256": "2f6d4b96b032593e1de65b391ee7252a70227bff398ef1b94658fea17818142f",
  "license": "gemma",
  "summary": "PI05 policy. State [8], action [7]. Image keys: image, image2, empty_camera_0. Check the processor mapping before using this revision."
 },
 {
  "name": "pusht",
  "title": "PushT video dataset",
  "slug": "huggingface-lerobot-pusht",
  "url": "https://huggingface.co/datasets/lerobot/pusht",
  "pin": "7628202a2180972f291ba1bc6723834921e72c19",
  "path": "meta/info.json",
  "size": 2261,
  "sha256": "0b46becc21ad92b117da1e95daf44110bb21d0bde75638b4ad167c8ccd959d38",
  "license": "mit",
  "summary": "v3.0 dataset with 206 episodes at 10 FPS. State [2], action [2]. Image keys: observation.image. Check the processor mapping before using this revision."
 },
 {
  "name": "aloha_sim_transfer_cube_human",
  "title": "ALOHA transfer cube · human video",
  "slug": "huggingface-lerobot-aloha-sim-transfer-cube-human",
  "url": "https://huggingface.co/datasets/lerobot/aloha_sim_transfer_cube_human",
  "pin": "6a43d500f101255823a9d2b9dc244eeb01a2cd31",
  "path": "meta/info.json",
  "size": 2676,
  "sha256": "3fbcb7c176bed7cb429bc739d9d7451d1611551e7cb714e19b61a6453feedd85",
  "license": "mit",
  "summary": "v3.0 dataset with 50 episodes at 50 FPS. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "aloha_sim_insertion_human",
  "title": "ALOHA insertion · human video",
  "slug": "huggingface-lerobot-aloha-sim-insertion-human",
  "url": "https://huggingface.co/datasets/lerobot/aloha_sim_insertion_human",
  "pin": "cc571a3c661df81b566dbfde3d5c1e85fcdf7884",
  "path": "meta/info.json",
  "size": 2676,
  "sha256": "e4b2acb5cca409211b4b3b92c5abdadd833e459dcfa3d1bbdfa682fc09d99265",
  "license": "mit",
  "summary": "v3.0 dataset with 50 episodes at 50 FPS. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "so101_sim_blue_cube",
  "title": "SO-101 blue cube simulation dataset",
  "slug": "huggingface-lerobot-so101-sim-blue-cube",
  "url": "https://huggingface.co/datasets/lerobot/so101_sim_blue_cube",
  "pin": "13510780bd0bd55b45d10dc6a14f0fb22d9e243f",
  "path": "meta/info.json",
  "size": 3675,
  "sha256": "e05619dd05679bbd34529e62d99c6c0f32914fe6ce0db8b4ffe99a0218f4096f",
  "license": "apache-2.0",
  "summary": "v3.0 dataset with 200 episodes at 30 FPS. State [6], action [6]. Image keys: front, wrist. Check the processor mapping before using this revision."
 },
 {
  "name": "aloha_sim_transfer_cube_scripted",
  "title": "ALOHA transfer cube · scripted video",
  "slug": "huggingface-lerobot-aloha-sim-transfer-cube-scripted",
  "url": "https://huggingface.co/datasets/lerobot/aloha_sim_transfer_cube_scripted",
  "pin": "c5467ba9059e4c65f27775ced212076980a173fb",
  "path": "meta/info.json",
  "size": 3559,
  "sha256": "18de12c3529c1d6dcde6fe191891a5c34e4bc8168a22a7bb007c05e4014b6ea7",
  "license": "apache-2.0",
  "summary": "v3.0 dataset with 50 episodes at 50 FPS. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "aloha_sim_insertion_scripted",
  "title": "ALOHA insertion · scripted video",
  "slug": "huggingface-lerobot-aloha-sim-insertion-scripted",
  "url": "https://huggingface.co/datasets/lerobot/aloha_sim_insertion_scripted",
  "pin": "8ab660912970111cbb26738b11458e6fc4a4aed1",
  "path": "meta/info.json",
  "size": 2676,
  "sha256": "3fbcb7c176bed7cb429bc739d9d7451d1611551e7cb714e19b61a6453feedd85",
  "license": "mit",
  "summary": "v3.0 dataset with 50 episodes at 50 FPS. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "aloha_sim_insertion_human_image",
  "title": "ALOHA insertion · human images",
  "slug": "huggingface-lerobot-aloha-sim-insertion-human-image",
  "url": "https://huggingface.co/datasets/lerobot/aloha_sim_insertion_human_image",
  "pin": "d93d36acb3494629fcf890e7a359512446d0a7c1",
  "path": "meta/info.json",
  "size": 2543,
  "sha256": "274b228ac9a7b43791ab37111b3954c69a41f69bad28fd50431c16e68ca7d507",
  "license": "mit",
  "summary": "v3.0 dataset with 50 episodes at 50 FPS. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "aloha_sim_transfer_cube_human_image",
  "title": "ALOHA transfer cube · human images",
  "slug": "huggingface-lerobot-aloha-sim-transfer-cube-human-image",
  "url": "https://huggingface.co/datasets/lerobot/aloha_sim_transfer_cube_human_image",
  "pin": "7f12409e382ffd5ffa0e8018d2ef76d0a43d8c67",
  "path": "meta/info.json",
  "size": 2543,
  "sha256": "205e1148a05b184298b04b2359585c86e91dc0183eaf6918a7a44117a8c21f5c",
  "license": "mit",
  "summary": "v3.0 dataset with 50 episodes at 50 FPS. State [14], action [14]. Image keys: top. Check the processor mapping before using this revision."
 },
 {
  "name": "libero",
  "title": "LIBERO dataset",
  "slug": "huggingface-lerobot-libero",
  "url": "https://huggingface.co/datasets/lerobot/libero",
  "pin": "a1aaacb7f6cd6ee5fb43120f673cebb0cfea7dd4",
  "path": "meta/info.json",
  "size": 2968,
  "sha256": "630630a1a4f07fc9fc1f1b2b7987ed3bd034bd8cffaaf8a0e6939ae9c468445d",
  "license": "apache-2.0",
  "summary": "v3.0 dataset with 1693 episodes at 10 FPS. State [8], action [7]. Image keys: image, image2. Check the processor mapping before using this revision."
 },
 {
  "name": "svla_so101_pickplace",
  "title": "SO-101 pick and place",
  "slug": "huggingface-lerobot-svla-so101-pickplace",
  "url": "https://huggingface.co/datasets/lerobot/svla_so101_pickplace",
  "pin": "f641879e22172be7e8161d5e6c1503c2d2feb657",
  "path": "meta/info.json",
  "size": 3401,
  "sha256": "254909942a6cbfb4692a239e4d0aa5c68ec8eb16f81b6593985ea7f2bb2823e3",
  "license": "apache-2.0",
  "summary": "v3.0 dataset with 50 episodes at 30 FPS. State [6], action [6]. Image keys: up, side. Check the processor mapping before using this revision."
 },
 {
  "name": "svla_so100_pickplace",
  "title": "SO-100 pick and place",
  "slug": "huggingface-lerobot-svla-so100-pickplace",
  "url": "https://huggingface.co/datasets/lerobot/svla_so100_pickplace",
  "pin": "728583b5eaf9e739a7f119e2def466fa1d552402",
  "path": "meta/info.json",
  "size": 2623,
  "sha256": "aec8d0c7bd3d2dc693c160bd58f9fb6aabcbb24d4b28e2f09950a3aa6b246eef",
  "license": "apache-2.0",
  "summary": "v3.0 dataset with 50 episodes at 30 FPS. State [6], action [6]. Image keys: top, wrist. Check the processor mapping before using this revision."
 },
 {
  "name": "metaworld_mt50",
  "title": "MetaWorld MT50 dataset",
  "slug": "huggingface-lerobot-metaworld-mt50",
  "url": "https://huggingface.co/datasets/lerobot/metaworld_mt50",
  "pin": "b46a1c185a2368660650a82ac5a5083a56722f48",
  "path": "meta/info.json",
  "size": 2942,
  "sha256": "75bb576147cf85f68aef5c16f14b20cabb0b85828f501a7fe2bd45f6a2f46be5",
  "license": "apache-2.0",
  "summary": "v3.0 dataset with 2500 episodes at 80 FPS. State [4], action [4]. Image keys: observation.image. Check the processor mapping before using this revision."
 },
 {
  "name": "libero_plus",
  "title": "LIBERO Plus dataset",
  "slug": "huggingface-lerobot-libero-plus",
  "url": "https://huggingface.co/datasets/lerobot/libero_plus",
  "pin": "f3f49f426d75030177b18778374005bc12ccd588",
  "path": "meta/info.json",
  "size": 3389,
  "sha256": "5374c74f2c9ed44575d1ffa8d5528068bb601388d2a646e9e8b666ce83cf48a0",
  "license": "",
  "summary": "v3.0 dataset with 14347 episodes at 20 FPS. State [8], action [7]. Image keys: front, wrist. Check the processor mapping before using this revision."
 }
]
$pins$::jsonb) loop
    dataset := r->>'path' = 'meta/info.json';
    insert into public.artifacts(slug,source_provider,source_kind,source_repository,source_url,artifact_type,title,summary,license,imported_by_publisher_id,published_at)
    values(r->>'slug','huggingface',case when dataset then 'dataset' else 'model' end,'lerobot/'||(r->>'name'),r->>'url',case when dataset then 'dataset' else 'policy' end,r->>'title',r->>'summary',r->>'license',publisher,now())
    on conflict(source_provider,source_kind,source_repository) do nothing returning id into a;
    if a is null then continue; end if;
    insert into public.artifact_revisions(artifact_id,source_revision,source_revision_url,metadata,inspected_files,uncertainties,imported_by_publisher_id)
    values(a,r->>'pin',(r->>'url')||'/tree/'||(r->>'pin'),'{"inspection_boundary":"Pinned metadata only","compatibility_established":false}'::jsonb,
      jsonb_build_array(jsonb_build_object('path',r->>'path','size',r->'size','sha256',r->>'sha256')),
      '["No weights, dataset samples or robot commands executed. Processor behavior and task performance remain unverified."]'::jsonb,publisher)
    returning id into rev;
    update public.artifacts set latest_revision_id=rev where id=a;
  end loop;
end;
$catalog$;
commit;
